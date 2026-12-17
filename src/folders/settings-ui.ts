import { fieldsFor, settingsOf } from "../utils/settings/fields";
import { rows, type Target } from "../setting-rows";
import { Setting } from "obsidian";
import { FoldersManager } from "./manager";
import { t } from "../i18n/helpers";

export function renderFoldersSettings(containerEl: Target, manager: FoldersManager) {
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
        name: "Hide folders",
        desc: "If the configured folders should be hidden or not",
        control: { type: "toggle" },
        path: "myFolders.areFoldersHidden",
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
        path: "myFolders.addHiddenFoldersToObsidianIgnoreList",
        onChanged: value => manager.updateObsidianIgnoreList(!value)
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: 'Hide bottom status-bar "Folders are Hidden" indicator',
        desc: "If enable there will be no bottom-bar indicator-text telling you if this plugin is active.",
        control: { type: "toggle" },
        path: "myFolders.hideBottomStatusBarIndicatorText",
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
        path: "myFolders.enableCompatQuickExplorer"
    });
}
