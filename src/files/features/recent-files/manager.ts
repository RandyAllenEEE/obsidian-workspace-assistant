import { MarkdownView, Notice, TFile } from "obsidian";
import type AssistantPlugin from "../../../main";
import { t } from "../../../i18n/helpers";
import { LifecycleScope } from "../../../utils/lifecycle";
import { handleChange } from "../../../utils/settings/lifecycle";
import { RECENT_VIEW, recentEnabled } from "../../types";
import { createFilter } from "./filter";
import { record, remap, transform, type List } from "./history";
import { RecentStore } from "./storage";
import { RecentFilesView } from "./view";

export class RecentFilesManager {
    private readonly scope = new LifecycleScope();
    private readonly store: RecentStore;
    private include: (file: TFile) => boolean = () => true;
    private running = false;
    private disposed = false;
    private registered = false;
    private renamePending = false;

    constructor(readonly plugin: AssistantPlugin) {
        this.store = new RecentStore(plugin);
    }

    get settings() { return this.plugin.settings.myFiles.recentFiles; }
    get available() { return this.registered && !this.disposed && recentEnabled(this.plugin.settings.myFiles); }
    get data() { return this.store.data; }
    get list(): List {
        if (!this.settings.trackOpened) return "edited";
        if (!this.settings.trackEdited) return "opened";
        return this.data.activeList;
    }

    async initialize() {
        const { workspace } = this.plugin.app;
        // The view factory belongs to the plugin lifetime, not to the two tracking switches.
        try {
            this.plugin.registerView(RECENT_VIEW, leaf => new RecentFilesView(leaf, this));
        } catch {
            new Notice(t("Recent files view unavailable. Disable the standalone Recent Files plugin and restart."));
            return;
        }
        this.registered = true;
        this.plugin.registerHoverLinkSource?.(RECENT_VIEW, { display: t("Recent files"), defaultMod: true });
        this.plugin.addCommand({
            id: "recent-files-open",
            name: t("Open recent files"),
            checkCallback: checking => {
                if (!this.available) return false;
                if (!checking) handleChange(() => this.reveal());
                return true;
            }
        });
        await this.store.load();
        workspace.onLayoutReady(() => {
            if (this.disposed) return;
            if (this.available) this.prune({ dropMissing: true });
            else workspace.detachLeavesOfType(RECENT_VIEW);
        });
    }

    private async reveal() {
        const { workspace } = this.plugin.app;
        let leaf = workspace.getLeavesOfType(RECENT_VIEW)[0];
        if (!leaf) {
            const master = this.plugin.sidebarManager.getMasterFor(RECENT_VIEW);
            if (master) {
                await workspace.revealLeaf(master);
                await this.plugin.sidebarManager.contextualFeature.checkActiveBindingValidity();
                return;
            }
            const target = workspace.getLeftLeaf(false);
            if (!target) return;
            await target.setViewState({ type: RECENT_VIEW });
            leaf = target;
        }
        await workspace.revealLeaf(leaf);
    }

    onload() { this.syncFeatures(); }

    syncFeatures() {
        if (this.disposed) return;
        if (!this.available) {
            this.onunload();
            return;
        }
        const wasRunning = this.running;
        const { workspace, vault, metadataCache } = this.plugin.app;
        this.scope.reset();
        this.running = true;
        this.updateFilter();
        this.scope.event(workspace, workspace.on("file-open", file => {
            if (file && this.settings.trackOpened) this.track("opened", file);
            this.refreshViews(true);
        }));
        if (this.settings.trackEdited) {
            // Saving or switching notes immediately can skip quick-preview. A
            // reload also emits editor-change, but already matches the view data.
            this.scope.event(workspace, workspace.on("editor-change", (editor, view) => {
                if (this.settings.trackEdited && view instanceof MarkdownView && view.file) {
                    this.track("edited", view.file, () => editor.getValue() !== view.data);
                }
            }));
            this.scope.event(workspace, workspace.on("quick-preview", file => {
                if (this.settings.trackEdited) this.track("edited", file);
            }));
        }
        this.scope.event(vault, vault.on("rename", (file, oldPath) => {
            // Obsidian emits the parent rename before it indexes the children at their new paths.
            // Remap immediately, then resolve the batch without purging temporarily missing entries.
            const moved = remap(this.data, oldPath, file.path);
            if (moved) this.store.save();
            if (this.renamePending || (!moved && !this.hasPath(file.path))) return;
            this.renamePending = true;
            queueMicrotask(() => {
                this.renamePending = false;
                if (!this.disposed) this.prune();
            });
        }));
        this.scope.event(vault, vault.on("delete", file => {
            if (remap(this.data, file.path)) this.changed();
        }));
        if (this.settings.omittedTags.length) {
            this.scope.event(metadataCache, metadataCache.on("changed", file => {
                if (this.hasPath(file.path)) this.prune();
            }));
        }
        this.prune({ dropMissing: true });
        if (!wasRunning && workspace.layoutReady) this.refreshLayout();
    }

    private updateFilter() {
        try {
            this.include = createFilter(this.plugin.app, this.settings);
        } catch {
            new Notice(t("Invalid exclusion pattern. The previous filters are still active."));
        }
    }

    private track(list: List, file: TFile, hasChanges?: () => boolean) {
        if (!this.available || !(file instanceof TFile)) return;
        // Repeated edits of the same top item require neither a write nor a redraw.
        if (this.data[list][0] === file.path) return;
        if (!this.include(file) || (hasChanges && !hasChanges())) return;
        if (record(this.data, list, file.path, this.settings.maxLength)) this.changed();
    }

    file(path: string) {
        const file = this.plugin.app.vault.getAbstractFileByPath(path);
        return file instanceof TFile ? file : null;
    }

    private hasPath(path: string) {
        return this.data.opened.includes(path) || this.data.edited.includes(path);
    }

    private prune({ dropMissing = false } = {}) {
        if (!this.running || !this.plugin.app.workspace.layoutReady) return;
        const changed = transform(this.data, path => {
            const file = this.file(path);
            if (!file) return dropMissing ? undefined : path;
            return this.include(file) ? path : undefined;
        }, this.settings.maxLength);
        if (changed) this.store.save();
        this.refreshViews();
    }

    select(list: List) {
        if (!this.settings.trackEdited || !this.settings.trackOpened || list === this.data.activeList) return;
        this.data.activeList = list;
        this.changed();
    }

    remove(path: string, list = this.list) {
        const index = this.data[list].indexOf(path);
        if (index < 0) return;
        this.data[list].splice(index, 1);
        this.changed();
    }

    clear(list?: List) {
        if (!list || list === "opened") this.data.opened = [];
        if (!list || list === "edited") this.data.edited = [];
        this.changed();
    }

    private changed() {
        this.store.save();
        this.refreshViews();
    }

    private refreshViews(highlightOnly = false) {
        for (const leaf of this.plugin.app.workspace.getLeavesOfType(RECENT_VIEW)) {
            if (!(leaf.view instanceof RecentFilesView)) continue;
            if (highlightOnly) leaf.view.highlight();
            else leaf.view.render();
        }
    }

    private refreshLayout() {
        handleChange(async () => {
            await this.plugin.sidebarManager.refreshView(RECENT_VIEW);
            if (!this.disposed && this.registered && !this.available) {
                this.plugin.app.workspace.detachLeavesOfType(RECENT_VIEW);
            }
        });
    }

    onunload() {
        if (!this.running) return;
        this.running = false;
        this.scope.dispose();
        this.refreshLayout();
    }

    dispose() {
        this.disposed = true;
        this.running = false;
        this.scope.dispose();
        void this.store.stop().catch(() => {});
    }
}
