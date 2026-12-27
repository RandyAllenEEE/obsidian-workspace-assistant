import { expect, it } from "vitest";
import { getStatusBarElements } from "../src/statusbar/parser";
import { fixOrder } from "../src/statusbar/organizer";

it("reserves existing IDs when late plugins insert same-class items at the front", () => {
    const bar = document.body.createDiv();
    const first = bar.createDiv({ cls: "plugin-x" });
    const second = bar.createDiv({ cls: "plugin-x" });
    const ids = () => getStatusBarElements(bar).map(item => item.id);
    expect(ids()).toEqual(["plugin-x;1", "plugin-x;2"]);
    const inserted = document.createElement("div");
    inserted.className = "plugin-x";
    bar.prepend(inserted);
    expect(ids()).toEqual(["plugin-x;3", "plugin-x;1", "plugin-x;2"]);
    second.remove();
    expect(ids()).toEqual(["plugin-x;3", "plugin-x;1"]);
    bar.prepend(second);
    expect(ids()).toEqual(["plugin-x;2", "plugin-x;3", "plugin-x;1"]);
    fixOrder({ statusBar: bar, settings: {status: {"plugin-x;1": {visible: false, position: 1}}},
        rememberElementState() {} } as any);
    expect(first.hasClass("statusbar-organizer-element-hidden")).toBe(true);
    expect(inserted.hasClass("statusbar-organizer-element-hidden")).toBe(false);
    bar.appendChild(first.cloneNode(true));
    expect(new Set(ids()).size).toBe(4);
});

it("keeps same-class items distinguishable through repeated insertion and reordering", () => {
    const bar = document.body.createDiv();
    const known = new Map<Element, string>();
    for (let n=0; n<80; n++) {
        const item = bar.createDiv({cls:"status-bar-item plugin-sync mod-clickable"});
        if (n % 2 === 0) bar.prepend(item);
        if (n % 3 === 0) bar.appendChild(bar.firstChild!);
        const entries = getStatusBarElements(bar);
        expect(new Set(entries.map(i => i.id)).size).toBe(n + 1);
        for (const entry of entries) {
            if (known.has(entry.element)) expect(entry.id).toBe(known.get(entry.element));
            known.set(entry.element, entry.id);
        }
    }
});
