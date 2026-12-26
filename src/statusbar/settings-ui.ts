import type { Fields } from "../searchable-settings";
import { t } from "../i18n/helpers";
import { confirmAction } from "../utils/settings/confirm";
import { commitSettings } from "../utils/settings/save-queue";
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
                    let busy = false;
                    const target = barStatus[id];
                    row.addExtraButton(b => b.setIcon("trash-2").setTooltip(t("Remove orphan")).onClick(observe(async () => {
                        const { plugin, settings } = manager;
                        const stale = () => plugin.settingsWriter.isClosed() ||
                            settings.status[id] !== target || manager.getSnapshot().existsStatus[id];
                        if (busy || stale()) return;
                        busy = true;
                        b.setDisabled(true);
                        try {
                            if (!await confirmAction(manager.app, t("Remove this missing item?"), id,
                                t("Remove orphan"), t("Cancel"), plugin.settingsWriter.signal)) return;
                            if (stale()) {
                                if (!plugin.settingsWriter.isClosed()) refresh();
                                return;
                            }
                            const previous = settings.status;
                            const next = { ...previous };
                            delete next[id];
                            settings.status = next;
                            await commitSettings(undo => plugin.saveSettings(undo), () => {
                                if (settings.status === next) settings.status = previous;
                            });
                            if (!plugin.settingsWriter.isClosed()) {
                                fixOrder(manager);
                                refresh();
                            }
                        } finally {
                            busy = false;
                            b.setDisabled(false);
                        }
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
