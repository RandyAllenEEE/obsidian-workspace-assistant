import { expect, test, vi } from "vitest";
import type { Vault } from "obsidian";
import { ignoreFilter, mergeFilters, parseRules, syncFilters } from "../src/files/features/hide-folders/rules";
import { normalizeFilesSettings, createDefaultFilesSettings } from "../src/files/types";
import { changeBinding } from "../src/sidebar/bindings";
import type AssistantPlugin from "../src/main";
import { normalizeSettings, type SidebarTabsSettings } from "../src/settings";

test("batch and individual rules round trip using Windows line endings", () => {
    const values = ["attachments", "startsWith::_", "endsWith::_assets"];
    expect(parseRules(values.join("\r\n") + "\r\n", true)).toEqual(values);
    expect(parseRules("  \r\n", true)).toEqual([]);
    expect(parseRules("startsWITH::", false)).toBeNull();
    expect(parseRules("aa::bb", false)).toBeNull();
    expect(parseRules("A\na", true)).toBeNull();
    expect(parseRules("A\na", false)).toEqual(["A", "a"]);
    expect(parseRules("StartsWith::a\nstartsWith::a", false)).toBeNull();
});

test.each([
    ["a.b", "docs/A.b/z", "docs/axb/z"],
    ["startsWith::_", "docs/_sources/z", "docs/x_sources/z"],
    ["endsWith::_assets", "docs/a_assets/z", "docs/a_assets2/z"]
])("matches %s literally at folder boundaries", (rule, yes, no) => {
    const pattern = new RegExp(ignoreFilter(rule, true).slice(1, -1));
    expect(pattern.test(yes)).toBe(true);
    expect(pattern.test(no)).toBe(false);
});

test("only newly added entries are owned, including across reload", () => {
    const existing = ["mine", "duplicate"];
    const next = mergeFilters(existing, [], ["duplicate", "new"]);
    expect(existing).toEqual(["mine", "duplicate"]);
    expect(next.owned).toEqual(["new"]);
    const settings = createDefaultFilesSettings();
    settings.hideFolders.ownedIgnoreFilters = next.owned;
    const loaded = normalizeFilesSettings(settings).hideFolders;
    const list = [...next.filters, "external", "new"];
    expect(mergeFilters(list, loaded.ownedIgnoreFilters!, []).filters).toEqual([...existing, "external", "new"]);
});

test.each([{}, { getConfig: () => 42 }, { getConfig: () => { throw Error(); } },
    { getConfig: () => [] }, { getConfig: () => [], setConfig: () => {} }])(
    "fails visibly when the host cannot confirm exclusion changes", async api => {
        await expect(syncFilters(api as unknown as Vault, [], ["new"])).rejects.toThrow();
    });

test("does not overwrite edits between reading and writing the host preference", async () => {
    const values: string[] = [];
    const setConfig = vi.fn();
    const getConfig = vi.fn().mockReturnValueOnce(values).mockImplementation(() => { values.push("external"); return values; });
    await expect(syncFilters({ getConfig, setConfig } as unknown as Vault, [], ["new"])).rejects.toThrow();
    expect(setConfig).not.toHaveBeenCalled();
});

test("failed unbind restores layout without erasing a later move", async () => {
    const tab = { id: "x", order: 1, visible: false, side: "left" as const };
    const tabs: SidebarTabsSettings = { elements: { x: tab }, enabled: true, bindings: [{masterId: "y", slaveId: "x"}] };
    const plugin = { saveSettings: async () => { tab.order = 3; throw Error(); } } as unknown as AssistantPlugin;
    await expect(changeBinding(plugin, tabs, () => {
        tabs.bindings.splice(0);
        tab.visible = true;
        tab.order = 2;
    })).rejects.toThrow();
    expect(tabs.bindings).toHaveLength(1);
    expect(tab.visible).toBe(false);
    expect(tab.order).toBe(3);
});

test("adopting a legacy 3.1.1 configuration leaves the user's exclusion list unowned", () => {
    const saved = normalizeSettings();
    const old = saved.myFiles.hideFolders;
    old.addHiddenFoldersToObsidianIgnoreList = true;
    old.attachmentFolderNames = ["图表", "startsWith::ABC", "endsWith::assets"];
    saved.myFiles.recentFiles.omittedPaths = ["^Archive/"];
    const legacy = JSON.parse(JSON.stringify(saved));
    delete legacy.myFiles.hideFolders.ownedIgnoreFilters;
    const upgraded = normalizeSettings(legacy);
    expect(upgraded).toEqual(saved);
    expect(normalizeSettings(upgraded)).toEqual(upgraded);
    expect(legacy.myFiles.hideFolders).not.toHaveProperty("ownedIgnoreFilters");
});
