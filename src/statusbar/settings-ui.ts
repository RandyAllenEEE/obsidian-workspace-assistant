import type { Fields } from "../searchable-settings";
import { t } from "../i18n/helpers";
import { observe } from "../utils/settings/lifecycle";
import type { StatusBarManager } from "./manager";
import { fixOrder } from "./organizer";

export function renderStatusBarSettings(fields: Fields, manager: StatusBarManager, refresh: () => void) {
    const { rows, barStatus, existsStatus } = manager.getSnapshot();
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(row.name, (counts.get(row.name) ?? 0) + 1);

    const save = async () => {
        rows.forEach(({ id }, i) => barStatus[id].position = i);
        await manager.saveStatus(barStatus);
        fixOrder(manager);
    };

    fields.parent.push({
        type: "list",
        heading: t("Drag to reorder"),
        emptyState: t("No elements"),
        onReorder: observe(async (from, to) => {
            rows.splice(to, 0, ...rows.splice(from, 1));
            await save();
        }),
        items: rows.map(({ name, index, id, element }) => ({
            name: name.replace(/^plugin-(obsidian-)?/, "").replace(/-/g, " ") +
                ((counts.get(name) ?? 0) > 1 ? " (" + index + ")" : ""),
            aliases: ["status bar", t("Drag to reorder")],
            render(row) {
                if (!existsStatus[id]) {
                    row.setDesc(t("This element is currently not present in the status bar."));
                    row.addExtraButton(b => b.setIcon("trash-2").setTooltip(t("Remove orphan")).onClick(observe(async () => {
                        const i = rows.findIndex(r => r.id === id);
                        if (i < 0 || manager.getSnapshot().existsStatus[id]) return refresh();
                        rows.splice(i, 1);
                        delete barStatus[id];
                        await save();
                        refresh();
                    })));
                    return;
                }
                if (element) {
                    const preview = row.descEl.createSpan({ cls: "wa-status-preview" });
                    preview.setAttribute("inert", "");
                    element.childNodes.forEach(node => preview.appendChild(node.cloneNode(true)));
                }
                row.addToggle(toggle => toggle.setValue(barStatus[id].visible).onChange(observe(async visible => {
                    barStatus[id].visible = visible;
                    await save();
                })));
            }
        }))
    });
}
