import { App } from "obsidian";
import AssistantPlugin from "../main";
import { AutoHideFeature } from "./features/auto-hide";
import { RibbonFeature } from "./features/ribbon";
import { SidebarTabsFeature } from "./features/tabs";
import { ContextualSplitFeature } from "./features/contextual-split";

export class SidebarManager {
    app: App;
    plugin: AssistantPlugin;
    autoHideFeature: AutoHideFeature;
    ribbonFeature: RibbonFeature;
    tabsFeature: SidebarTabsFeature;
    contextualFeature: ContextualSplitFeature;
    private isLoaded = false;

    constructor(app: App, plugin: AssistantPlugin) {
        this.app = app;
        this.plugin = plugin;
        this.autoHideFeature = new AutoHideFeature(app, plugin);
        this.ribbonFeature = new RibbonFeature(app, plugin);
        this.contextualFeature = new ContextualSplitFeature(app, plugin);
        this.tabsFeature = new SidebarTabsFeature(
            app,
            plugin,
            () => this.contextualFeature.checkActiveBindingValidity()
        );
    }

    async onload() {
        if (this.isLoaded || !this.plugin.settings.mySideBar.enabled) return;
        this.isLoaded = true;
        await this.syncFeatures();
    }

    async syncFeatures() {
        const active = () => this.isLoaded && this.plugin.settings.mySideBar.enabled;
        if (!active()) return;
        const settings = this.plugin.settings.mySideBar;
        if (settings.autoHide?.enabled) this.autoHideFeature.onload();
        else this.autoHideFeature.onunload();
        if (settings.ribbon?.enabled) await this.ribbonFeature.onload();
        else this.ribbonFeature.onunload();
        if (!active()) return;
        if (settings.tabs?.enabled) {
            await this.tabsFeature.onload();
            if (active() && settings.tabs.enabled) this.contextualFeature.onload();
        } else {
            this.contextualFeature.onunload();
            this.tabsFeature.onunload();
        }
    }

    onunload() {
        if (!this.isLoaded) return;
        this.isLoaded = false;
        this.autoHideFeature.onunload();
        this.ribbonFeature.onunload();
        this.tabsFeature.onunload();
        this.contextualFeature.onunload();
    }

    refreshAfterSoftStartup() {
        if (!this.isLoaded || !this.plugin.settings.mySideBar.enabled) return;
        if (this.plugin.settings.mySideBar.ribbon?.enabled) this.ribbonFeature.refreshAfterSoftStartup();
        if (this.plugin.settings.mySideBar.tabs?.enabled) this.tabsFeature.refreshAfterSoftStartup();
    }
}
