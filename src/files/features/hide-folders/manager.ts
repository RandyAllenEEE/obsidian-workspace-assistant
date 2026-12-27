import { handleChange } from "../../../utils/settings/lifecycle";
import { ignoreFilter, syncFilters, parseRules, folderMatcher } from "./rules";
import { App, Notice, setIcon, type View } from "obsidian";
import AssistantPlugin from "../../../main";
import { HideFoldersSettings } from "../../types";
import { anchorMenu, filterExplorer, type FilterHandle } from "./compat";
import { t } from "../../../i18n/helpers";
import { LifecycleScope } from "../../../utils/lifecycle";

type FolderStyleSnapshot = {
    height: string;
    display: string;
    overflow: string;
};

const HIDDEN_FOLDER_CLASS = "obsidian-hide-folders--hidden";

export class HideFoldersFeature {
    app: App;
    plugin: AssistantPlugin;
    ribbonIconButton: HTMLElement | null = null;
    statusBarItem: HTMLElement | null = null;
    private filters = new Map<View, FilterHandle | null>();
    private matches: (path: string) => boolean = () => false;
    private observer: MutationObserver | null = null;
    private menuDocuments = new Set<Document>();
    private anchors = new Map<HTMLElement, () => void>();
    private scope = new LifecycleScope();
    private folderStyleSnapshots = new Map<HTMLElement, FolderStyleSnapshot>();
    private isLoaded = false;

    constructor(app: App, plugin: AssistantPlugin) {
        this.app = app;
        this.plugin = plugin;
    }

    get settings(): HideFoldersSettings {
        return this.plugin.settings.myFiles.hideFolders;
    }

    processFolders(recheck = false) {
        if (!this.isLoaded || !this.settings.enabled) return;
        const settings = this.settings;
        this.matches = folderMatcher(settings.attachmentFolderNames, settings.matchCaseInsensitive);
        if (recheck) this.restoreProcessedFolders();
        this.syncViews(true);
    }

    private syncViews(refresh = false) {
        if (!this.isLoaded) return;
        const { workspace } = this.app;
        const enabled = this.settings.areFoldersHidden && this.settings.attachmentFolderNames.length > 0;
        const leaves = enabled ? workspace.getLeavesOfType?.("file-explorer") ?? [] : [];
        const views = new Set(leaves.filter(leaf => !leaf.isDeferred).map(leaf => leaf.view));

        let changed = refresh;
        for (const [view, handle] of this.filters) {
            if (views.has(view)) continue;
            changed = true;
            this.filters.delete(view);
            handle?.dispose();
        }
        for (const view of views) {
            if (this.filters.has(view)) {
                if (refresh) this.filters.get(view)?.refresh();
                continue;
            }
            changed = true;
            const handle = filterExplorer(view, path => this.matches(path), () => {
                if (!handle || this.filters.get(view) !== handle) return;
                this.filters.set(view, null);
                handle.dispose();
                this.observeRows();
            });
            this.filters.set(view, handle ?? null);
            handle?.refresh();
        }

        const docs = new Set<Document>();
        if (enabled && this.settings.enableCompatQuickExplorer) {
            docs.add(document);
            workspace.iterateAllLeaves?.(leaf => {
                if (!leaf.isDeferred) docs.add(leaf.view.containerEl.ownerDocument);
            });
        }
        if (changed || docs.size !== this.menuDocuments.size || [...docs].some(d => !this.menuDocuments.has(d))) {
            this.menuDocuments = docs;
            this.observeRows();
        }
    }

    private observeRows() {
        this.observer?.disconnect();
        if (!this.menuDocuments.size && ![...this.filters.values()].includes(null)) {
            this.observer = null;
            this.applyRows();
            return;
        }
        const observer = this.observer = new MutationObserver(records => {
            if (records.some(record => {
                if (record.type === "attributes") return true;
                const target = record.target as Element;
                if (target.closest?.(".qe-popup-menu, .nav-files-container")) return true;
                return [...record.addedNodes, ...record.removedNodes].some(node => {
                    const el = node as Element;
                    const selector = ".qe-popup-menu, .nav-folder-title, .is-qe-folder";
                    return el.matches?.(selector) || el.querySelector?.(selector);
                });
            })) this.applyRows();
        });
        for (const [view, handle] of this.filters) {
            if (!handle) observer.observe(view.containerEl, {
                childList: true, subtree: true, attributeFilter: ["data-path"]
            });
        }
        for (const doc of this.menuDocuments) {
            observer.observe(doc.body, {childList: true, subtree: true, attributeFilter: ["data-file-path"]});
        }
        this.applyRows();
    }

    private applyRows() {
        if (!this.isLoaded) return;
        const wanted = new Set<HTMLElement>();
        for (const [view, handle] of this.filters) {
            if (handle) continue;
            for (const title of view.containerEl.querySelectorAll<HTMLElement>(".nav-folder-title[data-path]")) {
                if (title.parentElement && this.matches(title.dataset.path!)) wanted.add(title.parentElement);
            }
        }
        const menus = new Set<HTMLElement>();
        for (const doc of this.menuDocuments) {
            const rootMenu = doc.querySelector<HTMLElement>(".qe-popup-menu");
            if (!rootMenu) continue;
            for (const item of doc.querySelectorAll<HTMLElement>(".qe-popup-menu .is-qe-folder[data-file-path]")) {
                if (!this.matches(item.dataset.filePath!)) continue;
                wanted.add(item);
                menus.add(rootMenu);
            }
        }
        for (const [menu, undo] of this.anchors) {
            if (!menus.has(menu)) { undo(); this.anchors.delete(menu); }
        }
        for (const menu of menus) {
            if (!this.anchors.has(menu)) this.anchors.set(menu, anchorMenu(menu));
        }
        for (const row of this.folderStyleSnapshots.keys()) {
            if (!wanted.has(row)) this.restoreFolder(row);
        }
        for (const row of wanted) {
            this.rememberFolderStyles(row);
            row.addClass(HIDDEN_FOLDER_CLASS);
            row.style.display = "none";
        }
    }

    async toggleFunctionality() {
        this.settings.areFoldersHidden = !this.settings.areFoldersHidden;
        this.updateUI();
        this.processFolders(true);
        await this.plugin.saveSettings();
        await this.updateObsidianIgnoreList();
    }

    updateUI() {
        if (this.ribbonIconButton) {
            this.ribbonIconButton.ariaLabel = this.settings.areFoldersHidden ? t('Show hidden folders') : t('Hide hidden folders again');
            setIcon(this.ribbonIconButton, this.settings.areFoldersHidden ? "eye" : "eye-off");
        }
        if (this.statusBarItem) {
            this.statusBarItem.setText(this.settings.areFoldersHidden ? t('Configured folders are hidden') : "");
        }
    }

    private syncing = Promise.resolve();

    updateObsidianIgnoreList(disabling = false) {
        const { plugin, settings } = this;
        if (!settings.addHiddenFoldersToObsidianIgnoreList && !disabling) return Promise.resolve();
        this.syncing = this.syncing.then(async () => {
            if (plugin.settingsWriter.isClosed() || settings !== this.settings) return;
            if (!settings.addHiddenFoldersToObsidianIgnoreList && !disabling) return;
            const owned = settings.ownedIgnoreFilters ?? [];
            const active = settings.addHiddenFoldersToObsidianIgnoreList && settings.areFoldersHidden;
            if (!active && owned.length === 0) return;
            const rules = active ? parseRules(settings.attachmentFolderNames.join("\n"), settings.matchCaseInsensitive) : [];
            if (!rules) throw new Error("Invalid folder rule");
            const wanted = rules.map(rule => ignoreFilter(rule, settings.matchCaseInsensitive));
            const next = await syncFilters(this.app.vault, owned, wanted);
            if (plugin.settingsWriter.isClosed() || settings !== this.settings) return;
            if (JSON.stringify(owned) !== JSON.stringify(next)) {
                settings.ownedIgnoreFilters = next;
                await plugin.saveSettings();
            } else if (plugin.settingsWriter.hasPendingChanges()) {
                await plugin.settingsWriter.flush();
            }
        }).catch(() => {
            if (!plugin.settingsWriter.isClosed()) new Notice(t("Folder settings saved. Exclusions may be out of sync. Retry in settings."));
        });
        return this.syncing;
    }

    createBottomStatusBarIndicatorTextItem() {
        if (this.statusBarItem) return; // prevent multiple instantiations

        // This adds a status bar item to the bottom of the app.
        this.statusBarItem = this.plugin.addStatusBarItem();
        this.statusBarItem.setText(this.settings.areFoldersHidden ? t('Configured folders are hidden') : "");
    }

    private rememberFolderStyles(folder: HTMLElement) {
        if (this.folderStyleSnapshots.has(folder)) return;
        this.folderStyleSnapshots.set(folder, {
            height: folder.style.height,
            display: folder.style.display,
            overflow: folder.style.overflow
        });
    }

    private restoreFolder(folder: HTMLElement) {
        const snapshot = this.folderStyleSnapshots.get(folder);
        folder.style.height = snapshot?.height ?? "";
        folder.style.display = snapshot?.display ?? "";
        folder.style.overflow = snapshot?.overflow ?? "";
        folder.removeClass(HIDDEN_FOLDER_CLASS);
        this.folderStyleSnapshots.delete(folder);
    }

    private restoreProcessedFolders() {
        Array.from(this.folderStyleSnapshots.keys()).forEach((folder) => this.restoreFolder(folder));
        document.querySelectorAll<HTMLElement>(`.${HIDDEN_FOLDER_CLASS}`).forEach((folder) => this.restoreFolder(folder));
        this.folderStyleSnapshots.clear();
    }

    async onload() {
        if (this.isLoaded) return;
        if (!this.settings.enabled) return;
        this.isLoaded = true;
        this.scope.reset();

        console.log(t("Loading Hide Folders"));
        const loadToken = this.scope.token();

        // Ribbon Icon
        this.ribbonIconButton = this.plugin.addRibbonIcon(
            this.settings.areFoldersHidden ? "eye" : "eye-off",
            this.settings.areFoldersHidden ? t('Show hidden folders') : t('Hide hidden folders again'),
            (evt: MouseEvent) => {
                handleChange(() => this.toggleFunctionality());
            }
        );

        if (!this.settings.hideBottomStatusBarIndicatorText) {
            this.createBottomStatusBarIndicatorTextItem();
        } else if (this.statusBarItem) {
            this.statusBarItem.remove();
            this.statusBarItem = null;
        }

        const { workspace, vault } = this.app;
        const sync = () => this.syncViews();
        this.scope.event(workspace, workspace.on("layout-change", sync));
        this.scope.event(workspace, workspace.on("active-leaf-change", sync));
        this.scope.event(vault, vault.on("rename", () => {
            queueMicrotask(() => {
                if (this.scope.isCurrent(loadToken)) this.processFolders(true);
            });
        }));
        const ready = () => {
            if (this.scope.isCurrent(loadToken)) this.processFolders(true);
        };
        if (workspace.layoutReady) ready();
        else workspace.onLayoutReady(ready);
    }

    onunload() {
        if (!this.isLoaded) return;
        this.isLoaded = false;
        this.scope.dispose();
        this.observer?.disconnect();
        this.observer = null;
        for (const handle of this.filters.values()) handle?.dispose();
        this.filters.clear();
        this.menuDocuments.clear();
        for (const undo of this.anchors.values()) undo();
        this.anchors.clear();
        this.restoreProcessedFolders();
        this.ribbonIconButton?.remove();
        this.ribbonIconButton = null;
        this.statusBarItem?.remove();
        this.statusBarItem = null;
    }
}
