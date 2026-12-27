import { describe, expect, it, vi } from "vitest";
import { MarkdownView, TFile } from "obsidian";
import { normalizeSettings } from "../src/settings";
import { RecentFilesManager } from "../src/files/features/recent-files/manager";
import { RecentStore } from "../src/files/features/recent-files/storage";
import { createFilter } from "../src/files/features/recent-files/filter";
import { emptyHistory, parseHistory, record, remap, transform } from "../src/files/features/recent-files/history";

function events() {
    const listeners = new Map<string, Set<(...args: any[]) => void>>();
    return {
        on(name: string, listener: (...args: any[]) => void) {
            if (!listeners.has(name)) listeners.set(name, new Set());
            listeners.get(name)!.add(listener);
            return { name, listener };
        },
        offref(ref: any) { listeners.get(ref.name)?.delete(ref.listener); },
        emit(name: string, ...args: any[]) { listeners.get(name)?.forEach(fn => fn(...args)); },
        count(name: string) { return listeners.get(name)?.size ?? 0; }
    };
}

function fixture(initial?: string) {
    let disk = initial;
    const adapter = {
        exists: vi.fn(async () => disk !== undefined),
        read: vi.fn(async () => disk),
        write: vi.fn(async (_path, text) => { disk = text; }),
        process: vi.fn(async (_path, apply) => { disk = apply(disk); return disk; })
    };
    const files = new Map<string, TFile>();
    function file(path: string) {
        const f = new TFile(path);
        files.set(path, f);
        return f;
    }
    const vault = { ...events(), configDir: ".custom", adapter, getAbstractFileByPath: (path: string) => files.get(path) };
    const leaves: any[] = [];
    const openFile = vi.fn();
    const workspace = {
        ...events(), layoutReady: true, onLayoutReady: (cb: () => void) => cb(),
        getActiveFile: () => files.get("A.md"), getLeavesOfType: () => leaves,
        getLeaf: vi.fn(() => ({ openFile })), detachLeavesOfType: vi.fn(() => { leaves.length = 0; })
    };
    const app = { workspace, vault, metadataCache: { ...events(), getFileCache: vi.fn() } };
    const plugin = {
        app, settings: normalizeSettings(), manifest: { id: "wa" },
        registerEvent: vi.fn(), registerView: vi.fn(), registerHoverLinkSource: vi.fn(),
        addCommand: vi.fn(), saveSettings: vi.fn(), sidebarManager: { refreshView: vi.fn() }
    };
    async function show() {
        const leaf: any = { app };
        leaf.view = plugin.registerView.mock.calls[0][1](leaf);
        leaves.push(leaf);
        await leaf.view.onOpen();
        return leaf.view.contentEl as HTMLElement;
    }
    return { plugin, workspace, app, vault, file, show, files, adapter, openFile, disk: () => disk };
}

describe("My Files settings and history", () => {
    it("validates nested defaults without coupling hidden folders to history", () => {
        const input = { myFiles: { hideFolders: { attachmentFolderNames: ["assets", 9] },
            recentFiles: { trackOpened: false, trackEdited: "false", omittedTags: ["ok", null], maxLength: -4 } } };
        const { myFiles } = normalizeSettings(input as any);
        expect(myFiles.hideFolders.attachmentFolderNames).toEqual(["assets"]);
        expect(myFiles.recentFiles).toMatchObject({ trackOpened: false, trackEdited: true, maxLength: 50,
            omittedPaths: [], omittedTags: ["ok"] });
        myFiles.recentFiles.omittedPaths.push("private");
        expect(normalizeSettings().myFiles.recentFiles.omittedPaths).toEqual([]);
    });

    it("deduplicates, caps and remaps exact paths and subtrees in both lists", () => {
        const data = emptyHistory();
        for (const path of ["A", "B", "B2/c", "B/c", "B/c"]) record(data, "opened", path, 3);
        expect(data.opened).toEqual(["B/c", "B2/c", "B"]);
        record(data, "edited", "B/c", 3);
        record(data, "edited", "C/c", 3);
        expect(record(data, "edited", "C/c", 3)).toBe(false);
        remap(data, "B", "C");
        expect(data.edited).toEqual(["C/c"]);
        expect(data.opened).toEqual(["C/c", "B2/c", "C"]);
        remap(data, "C");
        expect(data).toEqual({ edited: [], opened: ["B2/c"], activeList: "edited" });
        expect(transform(data, path => path)).toBe(false);
    });

    it("matches path and individual frontmatter tags plus nested bookmarks when available", () => {
        const { app, plugin, file } = fixture();
        const settings = plugin.settings.myFiles.recentFiles;
        Object.assign(settings, { omittedPaths: ["^Archive/"], omittedTags: ["^skip$"], omitBookmarks: true });
        const include = createFilter(app as any, settings);
        expect(include(file("Archive/A.md"))).toBe(false);
        expect(include(file("assets/A.md"))).toBe(true);
        app.metadataCache.getFileCache.mockReturnValueOnce({ frontmatter: { tags: ["other", "skip"] } });
        expect(include(file("B.md"))).toBe(false);
        app.metadataCache.getFileCache.mockReturnValueOnce({ frontmatter: { tags: "skip" } });
        expect(include(file("C.md"))).toBe(false);
        Object.assign(app, { internalPlugins: { getEnabledPluginById: () => ({ items: [{ items: [{ path: "D.md" }] }] }) } });
        expect(include(file("D.md"))).toBe(false);
        expect(include(file("E.md"))).toBe(true);
        Object.assign(app, { internalPlugins: { getEnabledPluginById: () => { throw Error("reloading"); } } });
        expect(include(file("E.md"))).toBe(true);
    });
});

describe("Recent files view and tracking", () => {
    it("records edits before an immediate save without counting external reloads", async () => {
        const { plugin, file, workspace } = fixture();
        const manager = new RecentFilesManager(plugin as any);
        await manager.initialize();
        manager.onload();
        const note = file("Project/A.md");
        const view = Object.assign(Object.create(MarkdownView.prototype), { file: note, data: "synced" });
        const editor = { getValue: vi.fn(() => "synced") };
        const edit = () => workspace.emit("editor-change", editor, view);
        edit();
        expect(manager.data.edited).toEqual([]);
        editor.getValue.mockReturnValue("edited");
        edit();
        expect(manager.data.edited).toEqual([note.path]);
        expect(manager.data.opened).toEqual([]);
        edit();
        workspace.emit("quick-preview", note);
        expect(editor.getValue).toHaveBeenCalledTimes(2);
        expect(manager.data.edited).toEqual([note.path]);
        manager.settings.trackEdited = false;
        manager.syncFeatures();
        expect(workspace.count("editor-change")).toBe(0);
        manager.dispose();
    });

    it("tracks two lists across every switch combination and updates all existing views", async () => {
        const { plugin, show, workspace, file, openFile } = fixture();
        const manager = new RecentFilesManager(plugin as any);
        await manager.initialize();
        manager.onload();
        const view = await show();
        const second = await show();
        const a = file("A.md"), b = file("B.md"), c = file("C.md");
        workspace.emit("file-open", a);
        workspace.emit("quick-preview", a);
        workspace.emit("quick-preview", a);
        workspace.emit("file-open", b);
        workspace.emit("file-open", c);
        expect(manager.data).toEqual({ opened: ["C.md", "B.md", "A.md"], edited: ["A.md"], activeList: "edited" });
        const switches = () => view.querySelectorAll(".wa-recent-switch button");
        expect(switches()).toHaveLength(2);
        expect(view.querySelector(".is-active")?.textContent).toBe("A");
        (switches()[0] as HTMLElement).click();
        expect(second.querySelectorAll(".wa-recent-row")).toHaveLength(3);
        view.querySelector(".nav-file-title")!.dispatchEvent(new MouseEvent("click", { ctrlKey: true }));
        expect(workspace.getLeaf).toHaveBeenCalledWith("tab");
        expect(openFile).toHaveBeenCalledWith(c);
        view.querySelector<HTMLButtonElement>(".wa-recent-remove")!.click();
        expect(manager.data.opened).toEqual(["B.md", "A.md"]);
        expect(manager.data.edited).toEqual(["A.md"]);
        manager.settings.trackOpened = false;
        manager.syncFeatures();
        expect(switches()).toHaveLength(0);
        workspace.emit("file-open", c);
        expect(manager.data.opened).toEqual(["B.md", "A.md"]);
        expect(manager.list).toBe("edited");
        manager.settings.trackOpened = true;
        manager.settings.trackEdited = false;
        manager.syncFeatures();
        expect(manager.list).toBe("opened");
        expect(switches()).toHaveLength(0);
        expect(workspace.count("quick-preview")).toBe(0);
        manager.settings.trackOpened = false;
        manager.syncFeatures();
        await Promise.resolve();
        expect(workspace.detachLeavesOfType).toHaveBeenCalledWith("recent-files");
        expect(workspace.count("file-open")).toBe(0);
        manager.settings.trackEdited = manager.settings.trackOpened = true;
        manager.syncFeatures();
        expect(manager.list).toBe("opened");
        expect(manager.data.edited).toEqual(["A.md"]);
        expect(workspace.count("file-open")).toBe(1);
        expect(plugin.registerView).toHaveBeenCalledTimes(1);
        manager.clear("opened");
        expect(manager.data.edited).toHaveLength(1);
        manager.clear();
        expect(manager.data.edited).toHaveLength(0);
        expect(plugin.saveSettings).not.toHaveBeenCalled();
        manager.dispose();
        expect(workspace.count("quick-preview")).toBe(0);
    });

    it("prunes missing paths only after layout readiness and filters moved folders and changed tags", async () => {
        const f = fixture(JSON.stringify({ opened: ["A/missing.md", "A/old.md"], edited: [], activeList: "opened" }));
        f.workspace.layoutReady = false;
        let ready!: () => void;
        f.workspace.onLayoutReady = cb => { ready = cb; };
        const manager = new RecentFilesManager(f.plugin as any);
        manager.settings.omittedPaths = ["^Archive/Records/"];
        manager.settings.omittedTags = ["^private$"];
        await manager.initialize();
        manager.onload();
        expect(manager.data.opened).toHaveLength(2);
        f.file("A/old.md");
        f.workspace.layoutReady = true;
        ready();
        expect(manager.data.opened).toEqual(["A/old.md"]);
        f.vault.emit("rename", { path: "B" }, "A");
        await Promise.resolve();
        expect(manager.data.opened).toEqual(["B/old.md"]);
        const moved = f.file("B/old.md");
        f.vault.emit("rename", moved, "A/old.md");
        await Promise.resolve();
        expect(manager.data.opened).toEqual(["B/old.md"]);
        const journal = f.file("Archive/Records/journal.md");
        f.workspace.emit("file-open", journal);
        f.workspace.emit("quick-preview", journal);
        expect(manager.data.edited).toHaveLength(0);
        const b = f.file("B/new.md");
        f.workspace.emit("quick-preview", b);
        f.app.metadataCache.getFileCache.mockImplementation((file: TFile) =>
            file === b ? { frontmatter: { tags: "private" } } : {});
        f.app.metadataCache.emit("changed", b);
        expect(manager.data.edited).toHaveLength(0);
        f.vault.emit("delete", { path: "B" });
        expect(manager.data.opened).toHaveLength(0);
        manager.dispose();
    });

    it("does not take ownership of a conflicting third-party view", async () => {
        const f = fixture();
        f.plugin.registerView.mockImplementation(() => { throw Error("duplicate"); });
        const manager = new RecentFilesManager(f.plugin as any);
        await manager.initialize();
        manager.onload();
        expect(manager.available).toBe(false);
        expect(f.workspace.count("file-open")).toBe(0);
        expect(f.workspace.detachLeavesOfType).not.toHaveBeenCalled();
        manager.dispose();
    });
});

describe("Recent files persistence", () => {
    it("batches writes to the plugin directory and adds a quit task only when dirty", async () => {
        vi.useFakeTimers();
        const f = fixture();
        const store = new RecentStore(f.plugin as any);
        await store.load();
        const tasks = { addPromise: vi.fn() };
        f.workspace.emit("quit", tasks);
        expect(tasks.addPromise).not.toHaveBeenCalled();
        store.data.opened.push("A.md");
        store.save();
        store.data.activeList = "opened";
        store.save();
        f.workspace.emit("quit", tasks);
        expect(tasks.addPromise).toHaveBeenCalledTimes(1);
        await tasks.addPromise.mock.calls[0][0];
        expect(f.adapter.write).toHaveBeenCalledTimes(1);
        expect(f.adapter.write).toHaveBeenCalledWith(".custom/plugins/wa/recent-files.json", expect.any(String));
        expect(parseHistory(f.disk()!)).toEqual(store.data);
        const reloaded = new RecentStore(f.plugin as any);
        await reloaded.load();
        expect(reloaded.data).toEqual(store.data);
        await store.stop();
    });

    it.each(["{", "null", '{"opened":[0],"edited":[],"activeList":"edited"}'])("protects corrupt data %s", async text => {
        const f = fixture(text);
        const store = new RecentStore(f.plugin as any);
        await store.load();
        store.data.opened.push("A.md");
        store.save();
        await store.stop();
        expect(f.disk()).toBe(text);
        expect(f.adapter.write).not.toHaveBeenCalled();
        expect(f.adapter.process).not.toHaveBeenCalled();
    });

    it("does not overwrite a malformed replacement received after startup", async () => {
        const f = fixture(JSON.stringify(emptyHistory()));
        const store = new RecentStore(f.plugin as any);
        await store.load();
        await f.adapter.write(".custom/plugins/wa/recent-files.json", "{");
        store.data.opened.push("A.md");
        store.save();
        await expect(store.stop()).rejects.toThrow();
        expect(f.disk()).toBe("{");
    });

    it("retries a failed save and keeps both lists", async () => {
        vi.useFakeTimers();
        const f = fixture(JSON.stringify(emptyHistory()));
        f.adapter.process.mockRejectedValueOnce(new Error("offline"));
        const store = new RecentStore(f.plugin as any);
        await store.load();
        store.data.edited.push("A.md");
        store.save();
        await vi.advanceTimersByTimeAsync(250);
        store.data.opened.push("B.md");
        store.save();
        await store.stop();
        expect(f.adapter.process).toHaveBeenCalledTimes(2);
        expect(parseHistory(f.disk()!)).toEqual(store.data);
    });
});
