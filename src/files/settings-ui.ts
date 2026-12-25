import { fieldsFor, settingsOf } from "../utils/settings/fields";
import { createToggledSubSection, rows, type Target } from "../setting-rows";
import { Notice } from "obsidian";
import { moduleToggle } from "../utils/settings/module-toggle";
import { handleChange } from "../utils/settings/lifecycle";
import { HideFoldersFeature } from "./features/hide-folders/manager";
import { RecentFilesManager } from "./features/recent-files/manager";
import { FilesManager } from "./manager";
import { t } from "../i18n/helpers";

export function renderFilesSettings(target: Target, manager: FilesManager, refresh: () => void) {
    const { plugin, hideFolders, recentFiles } = manager;
    const enabled = () => plugin.settings.myFiles.enabled;
    createToggledSubSection(
        refresh, target, "Hide folders", () => hideFolders.settings.enabled,
        moduleToggle(plugin, () => hideFolders.settings, hideFolders, enabled),
        el => renderFoldersSettings(el, hideFolders)
    );
    createToggledSubSection(
        refresh, target, "Recent files", () => recentFiles.settings.enabled,
        moduleToggle(plugin, () => recentFiles.settings, recentFiles, enabled),
        el => renderRecentSettings(el, recentFiles)
    );
}

function renderRecentSettings(target: Target, manager: RecentFilesManager) {
    const { plugin, settings } = manager;
    const controls = rows(target);
    const fields = fieldsFor(controls, settingsOf(plugin));
    const sync = () => manager.syncFeatures();
    fields.field({
        name: "Track recently opened files", path: "myFiles.recentFiles.trackOpened",
        control: { type: "toggle" }, onChanged: sync
    });
    fields.field({
        name: "Track recently edited files", path: "myFiles.recentFiles.trackEdited",
        desc: "The list switch appears when both histories are enabled.",
        control: { type: "toggle" }, onChanged: sync
    });
    const commit = () => handleChange(async () => {
        await plugin.saveSettings();
        if (!plugin.settingsWriter.isClosed()) sync();
    });
    // Apply on blur. An intermediate "1" or "^" must never erase an entire list while typing.
    controls.custom("Maximum files per list", undefined, row => {
        row.addText(text => {
            text.setValue(String(settings.maxLength));
            text.inputEl.type = "number";
            text.inputEl.min = "1";
            text.inputEl.addEventListener("blur", () => {
                const limit = Number(text.inputEl.value);
                if (!Number.isSafeInteger(limit) || limit < 1) {
                    text.setValue(String(settings.maxLength));
                    new Notice(t("Enter a positive integer."));
                } else if (limit !== settings.maxLength) {
                    settings.maxLength = limit;
                    commit();
                }
            });
        });
    });
    for (const key of ["omittedPaths", "omittedTags"] as const) {
        const name = key === "omittedPaths" ? "Excluded file paths" : "Excluded frontmatter tags";
        controls.custom(name, "One regular expression per line. Applies to both lists.", row => {
            row.addTextArea(text => {
                text.setValue(settings[key].join("\n")).setPlaceholder(key === "omittedPaths" ? "^Journal/" : "^private$");
                text.inputEl.rows = 3;
                text.inputEl.addEventListener("blur", () => {
                    const patterns = text.inputEl.value.split("\n").map(line => line.trim()).filter(Boolean);
                    if (patterns.join("\n") === settings[key].join("\n")) return;
                    try {
                        patterns.forEach(pattern => new RegExp(pattern));
                    } catch {
                        text.setValue(settings[key].join("\n"));
                        new Notice(t("Invalid exclusion pattern. The previous filters are still active."));
                        return;
                    }
                    settings[key] = patterns;
                    commit();
                });
            });
        });
    }
    fields.field({
        name: "Exclude bookmarked files", path: "myFiles.recentFiles.omitBookmarks",
        control: { type: "toggle" }, onChanged: sync
    });
    controls.custom("Clear all recent files", "Removes both histories. Files in your vault are kept.", row => {
        row.addButton(button => button.setButtonText(t("Clear both lists")).setWarning().onClick(() => manager.clear()));
    });
}

function renderFoldersSettings(containerEl: Target, manager: HideFoldersFeature) {
    const plugin = manager.plugin;
    const settings = manager.settings;

    rows(containerEl).field(
        "Folders to hide",
        "The names of the folders to hide, one per line. Either exact folder-names, startsWith::FOLDERPREFIX, or endsWith::FOLDERSUFFIX",
        { type: "textarea", placeholder: t("attachments\nendsWith::_attachments") },
        () => settings.attachmentFolderNames.join("\n"),
        async (value) => {
            const newSettingsValue = value.split("\n");
            // remove removed folders from exclude list too
            await manager.removeSpecificFoldersFromObsidianIgnoreList(
                settings.attachmentFolderNames.filter((e) => !newSettingsValue.includes(e))
            );
            settings.attachmentFolderNames = newSettingsValue;
            await plugin.saveSettings();
            await manager.updateObsidianIgnoreList();
            manager.processFolders(true);
        }
    );

    rows(containerEl).field(
        "Ignore Upper/lowercase",
        "If enabled, 'SOMEFOLDER', 'someFolder', or 'sOmeFoldEr' will all be treated the same and matched.",
        { type: "toggle" },
        () => settings.matchCaseInsensitive,
        async (value) => {
            // remove all folders and re-add them later in the update function
            await manager.removeSpecificFoldersFromObsidianIgnoreList(settings.attachmentFolderNames);
            settings.matchCaseInsensitive = value;
            await plugin.saveSettings();
            await manager.updateObsidianIgnoreList();
            manager.processFolders(true);
        }
    );

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Hide configured folders",
        desc: "If the configured folders should be hidden or not",
        control: { type: "toggle" },
        path: "myFiles.hideFolders.areFoldersHidden",
        onChanged: async () => {
            await manager.updateObsidianIgnoreList();
            manager.updateUI();
            manager.processFolders(true);
        }
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Add Hidden Folders to Obsidian Exclusion-List",
        desc: "Excluded files will be hidden in Search, Graph View, and Unlinked Mentions, less noticeable in Quick Switcher and link suggestions.",
        control: { type: "toggle" },
        path: "myFiles.hideFolders.addHiddenFoldersToObsidianIgnoreList",
        onChanged: value => manager.updateObsidianIgnoreList(!value)
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: 'Hide bottom status-bar "Folders are Hidden" indicator',
        desc: "If enable there will be no bottom-bar indicator-text telling you if this plugin is active.",
        control: { type: "toggle" },
        path: "myFiles.hideFolders.hideBottomStatusBarIndicatorText",
        onChanged: value => {
            if (value) {
                manager.statusBarItem?.remove();
                manager.statusBarItem = null;
            } else manager.createBottomStatusBarIndicatorTextItem();
        }
    });

    let experimental: Target;
    if ("field" in containerEl) experimental = containerEl.section("Experimental & Unstable Settings");
    else {
        const experimentalSection = containerEl.createEl("details", {
            cls: "assistant-module-frame assistant-settings-subsection"
        });
        experimentalSection.createEl("summary", {
            cls: "assistant-settings-section-header",
            text: t("Experimental & Unstable Settings")
        });
        experimental = experimentalSection.createDiv();
    }

    fieldsFor(rows(experimental), settingsOf(plugin)).field({
        name: "[EXPERIMENTAL] Compatibility: quick-explorer by pjeby",
        desc: "[WARNING: UNSTABLE] Also hide hidden folders in the https://github.com/pjeby/quick-explorer plugin. Not affiliated with quick-explorer's author.",
        control: { type: "toggle" },
        path: "myFiles.hideFolders.enableCompatQuickExplorer"
    });
}
