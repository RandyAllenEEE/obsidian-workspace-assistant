import type AssistantPlugin from "../main";
import type { SidebarTabsSettings } from "../settings";
import { commitSettings } from "../utils/settings/save-queue";

// Preserve references used by layout observers. Undo only fields changed by this action.
export async function changeBinding(plugin: AssistantPlugin, tabs: SidebarTabsSettings, edit: () => void) {
    const before = tabs.bindings;
    const previous = Object.values(tabs.elements).map(tab => ({ tab, old: { ...tab } }));
    tabs.bindings = before.slice();
    const next = tabs.bindings;
    edit();
    const changes = previous.map(({ tab, old }) => ({ tab, old, applied: { ...tab } }));
    await commitSettings(undo => plugin.saveSettings(undo), () => {
        if (tabs.bindings !== next) return;
        tabs.bindings = before;
        for (const { tab, old, applied } of changes) {
            if (tabs.elements[tab.id] !== tab) continue;
            if (tab.visible === applied.visible) tab.visible = old.visible;
            if (tab.side === applied.side) tab.side = old.side;
            if (tab.order === applied.order) tab.order = old.order;
        }
    });
}
