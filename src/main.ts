import { moduleToggle } from "./utils/settings/module-toggle";
import { handleChange, settingsWriter, watchExit, reportApplyError } from "./utils/settings/lifecycle";
import { App, Plugin } from "obsidian";
import { AssistantSettings, normalizeSettings } from "./settings";
import { FilesManager } from "./files/manager";
import { renderFilesSettings } from "./files/settings-ui";
import { StatusBarManager } from "./statusbar/manager";
import { renderStatusBarSettings } from "./statusbar/settings-ui";
import { PluginsManager } from "./plugins/manager";
import { renderPluginsSettings } from "./plugins/settings-ui";
import { SnippetsManager } from "./snippets/manager";
import { renderSnippetsSettings } from "./snippets/settings-ui";
import { SearchableTab, SettingsTree } from "./searchable-settings";
import type { Fields } from "./searchable-settings";
import en from "./i18n/locales/en";
import { localizePluginInfo, t } from "./i18n/helpers";

import { SidebarManager } from "./sidebar/manager";
import { renderSidebarSettings } from "./sidebar/settings-ui";


export default class AssistantPlugin extends Plugin {
    readonly settingsWriter = settingsWriter(this, () => this.settings, data => this.saveData(data));
    settings: AssistantSettings;
    filesManager: FilesManager;
    pluginsManager: PluginsManager;
    statusBarManager: StatusBarManager;
    snippetsManager: SnippetsManager;
    sidebarManager: SidebarManager;

    async onload() {
        watchExit(this, this.settingsWriter);
        console.log(t("Loading Workspace Assistant..."));
        console.log(t("Loading Settings..."));
        await this.loadSettings();

        // Initialize Managers
        this.filesManager = new FilesManager(this.app, this);
        this.pluginsManager = new PluginsManager(this.app, this);
        this.statusBarManager = new StatusBarManager(this.app, this);
        this.snippetsManager = new SnippetsManager(this.app, this);
        this.sidebarManager = new SidebarManager(this.app, this);

        await this.filesManager.initialize();

        // Load modules if enabled
        if (this.settings.myFiles.enabled) await this.filesManager.onload();
        if (this.settings.myPlugins.enabled) await this.pluginsManager.onload();
        if (this.settings.myStatusBar.enabled) await this.statusBarManager.onload();
        if (this.settings.mySnippets.enabled) await this.snippetsManager.onload();
        if (this.settings.mySideBar.enabled) await this.sidebarManager.onload();

        // --- Centralized Command Registration ---

        // Folders
        this.addCommand({
            id: "toggle-attachment-folders",
            name: t("Toggle visibility of hidden folders"),
            callback: () => {
                if (this.settings.myFiles.enabled && this.settings.myFiles.hideFolders.enabled) {
                    handleChange(() => this.filesManager.hideFolders.toggleFunctionality());
                }
            }
        });

        // Snippets
        this.addCommand({
            id: `open-snippets-menu`,
            name: t(`Open snippets in status bar`),
            icon: `pantone-line`,
            callback: async () => {
                if (this.settings.mySnippets.enabled) this.snippetsManager.openMenu();
            }
        });
        this.addCommand({
            id: `open-snippets-create`,
            name: t(`Create new CSS snippet`),
            icon: `ms-css-file`,
            callback: async () => {
                if (this.settings.mySnippets.enabled) this.snippetsManager.openCreateModal();
            }
        });

        localizePluginInfo(this);
        this.addSettingTab(new AssistantSettingsTab(this.app, this));
    }

    onunload() {
        void this.settingsWriter.stop().catch(reportApplyError);
        console.log(t("Unloading Workspace Assistant..."));
        this.filesManager?.dispose();
        this.pluginsManager?.onunload();
        this.statusBarManager?.onunload();
        this.snippetsManager?.onunload();
        this.sidebarManager?.onunload();
    }

    async loadSettings() {
        const loadedData = await this.loadData();
        this.settings = normalizeSettings(loadedData);

        // Save cleaned settings to disk immediately
        await this.saveSettings();
    }

    saveSettings(restore?: () => void): Promise<void> {
        return this.settingsWriter.request(0, restore);
    }
}

class AssistantSettingsTab extends SearchableTab {
    plugin: AssistantPlugin;

    constructor(app: App, plugin: AssistantPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    protected defineSettings(): SettingsTree {
        const tree = new SettingsTree(t, (key) => en[key as keyof typeof en] ?? key);
        this.renderSections(tree);
        return tree;
    }
    private renderSections(containerEl: SettingsTree) {
        // MyFiles Section
        this.addPluginSection(
            containerEl,
            "My Files",
            () => this.plugin.settings.myFiles.enabled,
            moduleToggle(this.plugin, () => this.plugin.settings.myFiles, this.plugin.filesManager),
            (el) => {
                renderFilesSettings(el, this.plugin.filesManager, () => this.refreshSettings());
            }
        );

        // MyPlugins Section
        this.addPluginSection(
            containerEl,
            "My Plugins",
            () => this.plugin.settings.myPlugins.enabled,
            moduleToggle(this.plugin, () => this.plugin.settings.myPlugins, this.plugin.pluginsManager),
            (el) => {
                renderPluginsSettings(el, this.plugin.pluginsManager, (structure = true) => this.refreshSettings(structure));
            }
        );

        // MyStatusBar Section
        this.addPluginSection(
            containerEl,
            "My Status Bar",
            () => this.plugin.settings.myStatusBar.enabled,
            moduleToggle(this.plugin, () => this.plugin.settings.myStatusBar, this.plugin.statusBarManager),
            (el) => {
                renderStatusBarSettings(el, this.plugin.statusBarManager, () => this.refreshSettings());
            }
        );

        // MySnippets Section
        this.addPluginSection(
            containerEl,
            "My Snippets",
            () => this.plugin.settings.mySnippets.enabled,
            moduleToggle(this.plugin, () => this.plugin.settings.mySnippets, this.plugin.snippetsManager),
            (el) => {
                renderSnippetsSettings(el, this.plugin.snippetsManager, () => this.refreshSettings());
            }
        );

        // MySideBar Section
        this.addPluginSection(
            containerEl,
            "My SideBar",
            () => this.plugin.settings.mySideBar.enabled,
            moduleToggle(this.plugin, () => this.plugin.settings.mySideBar, this.plugin.sidebarManager),
            (el) => {
                renderSidebarSettings(el, this.plugin.sidebarManager, () => this.refreshSettings());
            }
        );
    }

    addPluginSection(
        containerEl: SettingsTree,
        key: Parameters<typeof t>[0],
        isEnabled: () => boolean,
        onToggle: (value: boolean) => Promise<void>,
        renderBody: (target: Fields) => void
    ) {
        const section = containerEl.group(containerEl.page(key), key);
        const aliases: Record<string, string[]> = {
            "My Files": [t("Folders to hide"), t("Recent files"), "exclude", "recent"],
            "My Plugins": [t("Default startup type for new plugins"), "delay"],
            "My Snippets": ["CSS", t("CSS snippet template")],
            "My SideBar": [t("Auto Hide"), t("Sidebar Tabs"), t("Ribbon Buttons")]
        };
        section.field(
            key,
            undefined,
            { type: "toggle" },
            isEnabled,
            async (enabled) => {
                await onToggle(enabled);
                this.refreshSettings();
            },
            aliases[key]
        );
        if (isEnabled()) renderBody(section);
    }
}
