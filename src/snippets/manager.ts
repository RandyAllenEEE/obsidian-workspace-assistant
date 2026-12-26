import { App, setIcon } from "obsidian";
import AssistantPlugin from "../main";
import { MySnippetsSettings } from "../settings";
import { EnhancedApp } from "./types";
import { addIcons } from "./icons/customIcons";
import snippetsMenu from "./ui/snippetsMenu";
import CreateSnippetModal from "./modal/createSnippetModal";
import { setAttributes } from "./util/setAttributes";
import { t } from "../i18n/helpers";

export class SnippetsManager {
    app: EnhancedApp;
    plugin: AssistantPlugin;
    settings: MySnippetsSettings;
    statusBarIcon: HTMLElement | undefined;
    private isLoaded = false;
    private statusBarSetupTimer: number | null = null;
    private loadGeneration = 0;
    private statusBarClickHandler = () => {
        snippetsMenu(this.app, this, this.settings);
    };

    constructor(app: App, plugin: AssistantPlugin) {
        this.app = app as EnhancedApp;
        this.plugin = plugin;
        this.settings = this.plugin.settings.mySnippets;
    }

    async onload() {
        if (this.isLoaded) return;
        this.isLoaded = true;
        const generation = ++this.loadGeneration;
        console.log(t('Loading MySnippets module...'));
        addIcons();

        // Ensure status bar icon is setup after layout ready
        if (this.app.workspace.layoutReady) {
            this.setupSnippetsStatusBarIcon();
        } else {
            this.app.workspace.onLayoutReady(() => {
                if (generation !== this.loadGeneration) return;
                if (!this.isLoaded) return;
                this.statusBarSetupTimer = window.setTimeout(() => {
                    this.statusBarSetupTimer = null;
                    if (generation !== this.loadGeneration) return;
                    this.setupSnippetsStatusBarIcon();
                }, 0);
            });
        }

        // Commands are registered once by main.ts and check module availability.
    }

    openMenu() {
        if (this.settings.enabled) snippetsMenu(this.app, this, this.settings);
    }

    openCreateModal() {
        if (this.settings.enabled) new CreateSnippetModal(this.app, this).open();
    }


    onunload() {
        if (!this.isLoaded) return;
        this.isLoaded = false;
        this.loadGeneration++;
        console.log(t('Unloading MySnippets module...'));
        if (this.statusBarSetupTimer !== null) {
            window.clearTimeout(this.statusBarSetupTimer);
            this.statusBarSetupTimer = null;
        }
        if (this.statusBarIcon) {
            this.removeStatusBarIcon();
        }
    }

    setupSnippetsStatusBarIcon() {
        if (!this.isLoaded || !this.settings.enabled) return;

        if (!this.settings.showStatusBarIcon) {
            if (this.statusBarIcon) {
                this.removeStatusBarIcon();
            }
            return;
        }

        if (this.statusBarIcon) return; // Already setup

        this.statusBarIcon = this.plugin.addStatusBarItem();
        this.statusBarIcon.addClass("MiniSettings-statusbar-button");
        this.statusBarIcon.addClass("mod-clickable");

        setAttributes(this.statusBarIcon, {
            "aria-label": "Configure Snippets",
            "aria-label-position": "top",
        });
        setIcon(this.statusBarIcon, "pantone-line");

        this.statusBarIcon.addEventListener("click", this.statusBarClickHandler);
    }

    updateStatusBar() {
        this.setupSnippetsStatusBarIcon();
    }

    private removeStatusBarIcon() {
        if (!this.statusBarIcon) return;
        this.statusBarIcon.removeEventListener("click", this.statusBarClickHandler);
        this.statusBarIcon.remove();
        this.statusBarIcon = undefined;
    }

    saveSettings() {
        return this.plugin.saveSettings();
    }
}
