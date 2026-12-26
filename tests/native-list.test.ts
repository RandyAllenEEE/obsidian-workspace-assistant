import { expect, test } from "vitest";
import { reorderSubset } from "../src/sidebar/settings-ui";

test("dragging reuses only the visible slots, including after a previous drag", () => {
    const all = ["a", "hidden", "b", "right", "c"].map((id, order) => ({id, order}));
    const rows = [all[0], all[2], all[4]];
    reorderSubset(rows, 2, 0);
    reorderSubset(rows, 1, 2);
    expect([...all].sort((a, b) => a.order - b.order).map(r => r.id)).toEqual(["c", "hidden", "b", "right", "a"]);
});
