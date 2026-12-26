import { expect, test } from "vitest";
import { reorderSubset } from "../src/sidebar/settings-ui";

test("dragging reuses only the visible slots, including after a previous drag", () => {
    const all = ["a", "hidden", "b", "right", "c"].map((id, order) => ({id, order}));
    const rows = [all[0], all[2], all[4]];
    reorderSubset(rows, 2, 0);
    reorderSubset(rows, 1, 2);
    expect([...all].sort((a, b) => a.order - b.order).map(r => r.id)).toEqual(["c", "hidden", "b", "right", "a"]);
});

test("sidebar traversal tolerates missing, malformed, cycling or throwing host fields", async () => {
    const { visitSplitLeaves, splitContainer, splitDimension } = await import("../src/sidebar/split-compat");
    const leaf = { view: { getViewType: () => "search" }, parent: { dimension: NaN } };
    const invalid = { get children() { throw Error(); }, get containerEl() { throw Error(); } };
    const children: unknown[] = [{ children: 1 }, invalid, null, leaf];
    children.push({ children });
    const visited: unknown[] = [];
    visitSplitLeaves({ children }, item => visited.push(item));
    expect(visited).toEqual([leaf]);
    expect(splitContainer(invalid)).toBeUndefined();
    expect(splitDimension(leaf as unknown as import("obsidian").WorkspaceLeaf)).toBeUndefined();
});
