import type { App } from "obsidian";
import type AssistantPlugin from "../main";
import { HideFoldersFeature } from "./features/hide-folders/manager";
import { RecentFilesManager } from "./features/recent-files/manager";

export class FilesManager {
    readonly hideFolders: HideFoldersFeature;
    readonly recentFiles: RecentFilesManager;

    constructor(app: App, readonly plugin: AssistantPlugin) {
        this.hideFolders = new HideFoldersFeature(app, plugin);
        this.recentFiles = new RecentFilesManager(plugin);
    }

    initialize() {
        return this.recentFiles.initialize();
    }

    async onload() {
        await this.syncFeatures();
    }

    async syncFeatures() {
        const files = this.plugin.settings.myFiles;
        if (files.enabled && files.hideFolders.enabled) await this.hideFolders.onload();
        else this.hideFolders.onunload();
        this.recentFiles.syncFeatures();
    }

    onunload() {
        this.hideFolders.onunload();
        this.recentFiles.onunload();
    }

    dispose() {
        this.hideFolders.onunload();
        this.recentFiles.dispose();
    }
}
