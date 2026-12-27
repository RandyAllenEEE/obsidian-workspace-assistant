import { expect, it, vi } from "vitest";
import { Plugin, TFile, TFolder } from "obsidian";
import { HideFoldersFeature } from "../src/files/features/hide-folders/manager";
import { normalizeSettings } from "../src/settings";

const tick = () => vi.advanceTimersByTimeAsync(180);

function setup() {
    vi.useFakeTimers();
    const hidden = new TFolder("Project/Attachments");
    const shown = new TFolder("Project/Other");
    const child = Object.assign(new TFile("Project/Attachments/demo.md"), { parent: hidden });
    const row = { file: child };
    const items = [shown, hidden, new TFile("Attachments")].map(file => ({ file }));
    const original = vi.fn(() => items);
    const reveal = vi.fn();
    const explorer = {
        containerEl: document.body.createDiv(),
        getSortedFolderItems: original, revealInFolder: reveal, requestSort: vi.fn(),
        tree: { selectedDoms: new Set([row]), focusedItem: row, deselectItem: vi.fn(), setFocusedItem: vi.fn() }
    };
    const legacy = { containerEl: document.body.createDiv() };
    const folder = legacy.containerEl.createDiv({cls: "nav-folder"});
    folder.style.display = "grid";
    const title = folder.createDiv({cls:"nav-folder-title"});
    title.dataset.path = hidden.path;
    const leaves = [{view: explorer}, {view:legacy}];
    const events = {on: vi.fn(), offref: vi.fn()};
    const workspace = { ...events, layoutReady: true, getLeavesOfType: () => leaves };
    const app = {workspace, vault:events};
    const plugin = Object.assign(new Plugin(app), {settings: normalizeSettings()});
    const manager = new HideFoldersFeature(app as any, plugin as any);
    return {manager, explorer, leaves, original, reveal, hidden, shown, child, folder, title, row};
}

it("filters only folders before layout and unhooks cleanly when a leaf closes", async () => {
    const {manager, explorer, original, reveal, hidden, shown, child, row, leaves} = setup();
    await manager.onload();
    await tick();
    expect(explorer.getSortedFolderItems().map(i => i.file)).toEqual([shown, expect.any(TFile)]);
    expect(explorer.tree.deselectItem).toHaveBeenCalledWith(row);
    expect(explorer.tree.setFocusedItem).toHaveBeenCalledWith(null);
    explorer.revealInFolder(child);
    explorer.revealInFolder(shown);
    expect(reveal.mock.calls).toEqual([[shown]]);
    hidden.path = "Project/Assets";
    manager.processFolders(true);
    await tick();
    expect(explorer.getSortedFolderItems()).toHaveLength(3);
    manager.settings.attachmentFolderNames = ["startsWith::ass", "endsWith::ther"];
    manager.processFolders(true);
    await tick();
    expect(explorer.getSortedFolderItems()).toHaveLength(1);
    leaves.shift();
    manager.processFolders(true);
    await tick();
    expect(explorer.getSortedFolderItems).toBe(original);
    manager.onunload();
});

it("falls back per view, restoring renamed, detached and recycled rows", async () => {
    const {manager, folder, title, explorer, original} = setup();
    await manager.onload();
    await tick();
    expect(folder.style.display).toBe("none");
    expect(explorer.getSortedFolderItems).not.toBe(original);
    title.dataset.path = "New";
    await tick();
    expect(folder.style.display).toBe("grid");
    title.dataset.path = "attachments";
    await tick();
    expect(folder.style.display).toBe("none");
    folder.remove();
    manager.onunload();
    expect(folder.style.display).toBe("grid");
    expect(explorer.getSortedFolderItems).toBe(original);
});

it("recovers from a failed refresh without leaking a half-installed filter", async () => {
    const {manager, explorer, original} = setup();
    const folder = explorer.containerEl.createDiv();
    folder.createDiv({cls:"nav-folder-title"}).dataset.path = "Attachments";
    explorer.requestSort.mockImplementation(() => { throw Error("unsupported"); });
    await manager.onload();
    await tick();
    expect(explorer.getSortedFolderItems).toBe(original);
    expect(folder.style.display).toBe("none");
    manager.onunload();
    expect(folder.style.display).toBe("");
});

it("does not overwrite another plugin's later wrapper on unload", async () => {
    const {manager, explorer} = setup();
    await manager.onload();
    await tick();
    const wrapped = explorer.getSortedFolderItems.bind(explorer);
    const later = vi.fn(() => wrapped());
    explorer.getSortedFolderItems = later;
    expect(later()).toHaveLength(2);
    manager.onunload();
    expect(explorer.getSortedFolderItems).toBe(later);
    expect(later()).toHaveLength(3);
});

it("updates a Quick Explorer popup outside the file explorer and restores its anchor", async () => {
    const { manager } = setup();
    manager.settings.enableCompatQuickExplorer = true;
    await manager.onload();
    const menu = document.body.createDiv({cls: "qe-popup-menu"});
    menu.style.top = "30px";
    const row = menu.createDiv({cls: "is-qe-folder"});
    row.dataset.filePath = "Attachments";
    await tick();
    expect(row.style.display).toBe("none");
    expect(menu.style.top).toBe("");
    manager.settings.enableCompatQuickExplorer = false;
    manager.processFolders(true);
    await tick();
    expect(row.style.display).toBe("");
    expect(menu.style.top).toBe("30px");
    manager.onunload();
});

it("detaches an unexpected row format and keeps other file explorers filtered", async () => {
    const {manager, leaves, explorer, hidden} = setup();
    const row = document.body.createDiv();
    const entry = row.createDiv();
    entry.createDiv({cls:"nav-folder-title"}).dataset.path = hidden.path;
    const changed = vi.fn(() => [{path: hidden.path}]);
    const extra = {containerEl:row, getSortedFolderItems:changed, requestSort:vi.fn()};
    leaves.push({view:extra});
    await manager.onload();
    expect(extra.getSortedFolderItems()).toEqual([{path:hidden.path}]);
    await tick();
    expect(extra.getSortedFolderItems).toBe(changed);
    expect(entry.style.display).toBe("none");
    expect(explorer.getSortedFolderItems()).toHaveLength(2);
    manager.onunload();
    expect(entry.style.display).toBe("");
});

it("handles a restored deferred explorer and ignores a fallback queued before unload", async () => {
    const {manager, leaves, explorer, original} = setup();
    Object.assign(leaves[0], {isDeferred:true});
    await manager.onload();
    expect(explorer.getSortedFolderItems).toBe(original);
    Object.assign(leaves[0], {isDeferred:false});
    manager.processFolders();
    expect(explorer.getSortedFolderItems()).toHaveLength(2);
    original.mockReturnValueOnce([{}] as any);
    explorer.getSortedFolderItems();
    manager.onunload();
    await tick();
    expect(explorer.getSortedFolderItems).toBe(original);
    expect(document.querySelector(".obsidian-hide-folders--hidden")).toBeNull();
});

it("restores a dismissed Quick Explorer menu before anchoring its replacement", async () => {
    const { manager } = setup();
    manager.settings.enableCompatQuickExplorer = true;
    const createMenu = () => {
        const menu = document.body.createDiv({cls: "qe-popup-menu"});
        menu.style.top = "23px";
        menu.style.bottom = "2px";
        const row = menu.createDiv({cls:"is-qe-folder"});
        row.dataset.filePath = "Project/Attachments";
        return {menu, row};
    };
    await manager.onload();
    const first = createMenu();
    await tick();
    expect(first.row.style.display).toBe("none");
    first.menu.remove();
    const second = createMenu();
    await tick();
    expect(first.menu.style.top).toBe("23px");
    expect(first.menu.style.bottom).toBe("2px");
    expect(first.row.style.display).toBe("");
    expect(second.row.style.display).toBe("none");
    manager.onunload();
    expect(second.menu.style.top).toBe("23px");
    expect(second.row.style.display).toBe("");
});
