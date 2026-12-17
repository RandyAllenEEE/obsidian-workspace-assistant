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

    rows(containerEl).field(
        "Hide folders",
        "If the configured folders should be hidden or not",
        { type: "toggle" },
        () => settings.areFoldersHidden,
        async (value) => {
            settings.areFoldersHidden = value;
            await plugin.saveSettings();
            await manager.updateObsidianIgnoreList();
            manager.updateUI();
            manager.processFolders(true);
        }
    );

    rows(containerEl).field(
        "Add Hidden Folders to Obsidian Exclusion-List",
        "Excluded files will be hidden in Search, Graph View, and Unlinked Mentions, less noticeable in Quick Switcher and link suggestions.",
        { type: "toggle" },
        () => settings.addHiddenFoldersToObsidianIgnoreList,
        async (value) => {
            settings.addHiddenFoldersToObsidianIgnoreList = value;
            await plugin.saveSettings();
            await manager.updateObsidianIgnoreList(!value);
        }
    );

    rows(containerEl).field(
        'Hide bottom status-bar "Folders are Hidden" indicator',
        "If enable there will be no bottom-bar indicator-text telling you if this plugin is active.",
        { type: "toggle" },
        () => settings.hideBottomStatusBarIndicatorText,
        async (value) => {
            settings.hideBottomStatusBarIndicatorText = value;
            if (value) {
                manager.statusBarItem?.remove();
                manager.statusBarItem = null;
            } else {
                manager.createBottomStatusBarIndicatorTextItem();
            }
            await plugin.saveSettings();
        }
    );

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

    rows(experimental).field(
        "[EXPERIMENTAL] Compatibility: quick-explorer by pjeby",
        "[WARNING: UNSTABLE] Also hide hidden folders in the https://github.com/pjeby/quick-explorer plugin. Not affiliated with quick-explorer's author.",
        { type: "toggle" },
        () => settings.enableCompatQuickExplorer,
        async (value) => {
            settings.enableCompatQuickExplorer = value;
            await plugin.saveSettings();
        }
    );
}
