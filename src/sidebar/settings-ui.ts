import { createToggledSubSection } from "../setting-rows";
import { moduleToggle } from "../utils/settings/module-toggle";
import { confirmAction } from "../utils/settings/confirm";
import { changeBinding } from "./bindings";
import { observe } from "../utils/settings/lifecycle";
import { fieldsFor, settingsOf } from "../utils/settings/fields";
import type { Fields } from "../searchable-settings";
import { SidebarManager } from "./manager";
import { t } from "../i18n/helpers";
import { SidebarTabElement } from "../settings";
import { GroupModal } from "./group-modal";
import { renderIconLike } from "../utils/icon";

export function renderSidebarSettings(containerEl: Fields, manager: SidebarManager, refresh: () => void) {
    // 1. Auto Hide Sub-menu
    createToggledSubSection(
        refresh,
        containerEl,
        "Auto Hide",
        () => manager.plugin.settings.mySideBar?.autoHide?.enabled ?? true,
        moduleToggle(
            manager.plugin,
            () => manager.plugin.settings.mySideBar.autoHide,
            manager.autoHideFeature,
            () => manager.plugin.settings.mySideBar.enabled
        ),
        (contentEl) => {
            renderAutoHideSettings(contentEl, manager);
        }
    );

    // 2. Ribbon Buttons Management
    createToggledSubSection(
        refresh,
        containerEl,
        "Ribbon Buttons",
        () => manager.plugin.settings.mySideBar?.ribbon?.enabled ?? true,
        moduleToggle(
            manager.plugin,
            () => manager.plugin.settings.mySideBar.ribbon,
            manager.ribbonFeature,
            () => manager.plugin.settings.mySideBar.enabled
        ),
        (contentEl) => {
            renderRibbonSettings(contentEl, manager);
        }
    );

    // 3. Sidebar Tabs Management
    createToggledSubSection(
        refresh,
        containerEl,
        "Sidebar Tabs",
        () => manager.plugin.settings.mySideBar?.tabs?.enabled ?? true,
        moduleToggle(
            manager.plugin,
            () => manager.plugin.settings.mySideBar.tabs,
            {
                async onload() {
                    await manager.tabsFeature.onload();
                    if (!manager.plugin.settingsWriter.isClosed() && manager.plugin.settings.mySideBar.enabled &&
                        manager.plugin.settings.mySideBar.tabs.enabled) manager.contextualFeature.onload();
                },
                onunload() {
                    manager.contextualFeature.onunload();
                    manager.tabsFeature.onunload();
                }
            },
            () => manager.plugin.settings.mySideBar.enabled
        ),
        (contentEl) => {
            renderSidebarTabsSettings(contentEl, manager, refresh);
        }
    );
}

function renderAutoHideSettings(containerEl: Fields, manager: SidebarManager) {
    const plugin = manager.plugin;


    // BASIC SETTINGS
    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Left sidebar hover",
        desc: "Enables the expansion and collapsing of the left sidebar on hover.",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.leftSidebar",
        onChanged: () => manager.autoHideFeature.updateSettings()
    });

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Right sidebar hover",
        desc: "Enables the expansion and collapsing of the right sidebar on hover.",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.rightSidebar",
        onChanged: () => manager.autoHideFeature.updateSettings()
    });

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Sync left and right",
        desc: "If enabled, hovering over the right sidebar will also expand the left sidebar at the same time, and vice versa. (Left and Right sidebar must both be enabled above)",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.syncLeftRight",
        onChanged: () => manager.autoHideFeature.updateSettings()
    });

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Overlay mode",
        desc: "Hover to preview a sidebar over the editor. Manually opened sidebars stay docked beside the editor.",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.overlayMode",
        onChanged: () => manager.autoHideFeature.updateSettings()
    });

    containerEl = containerEl.section("Behavior");

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Left sidebar pixel trigger",
        desc: "Specify the number of pixels from the left edge of the editor that will trigger the left sidebar to open on hover (must be greater than 0)",
        control: { type: "number", min: 1, step: 1 },
        path: "mySideBar.autoHide.leftSideBarPixelTrigger",
        onChanged: () => manager.autoHideFeature.updateSettings(),
        validationMessage: t("Enter a positive integer."),
        validate: value => Number.isSafeInteger(value) && value > 0
    });

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Right sidebar pixel trigger",
        desc: "Specify the number of pixels from the right edge of the editor that will trigger the right sidebar to open on hover (must be greater than 0)",
        control: { type: "number", min: 1, step: 1 },
        path: "mySideBar.autoHide.rightSideBarPixelTrigger",
        onChanged: () => manager.autoHideFeature.updateSettings(),
        validationMessage: t("Enter a positive integer."),
        validate: value => Number.isSafeInteger(value) && value > 0
    });

    containerEl = containerEl.section("Timing");

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Sidebar collapse delay",
        desc: "The delay in milliseconds before the sidebar collapses after the mouse has left. Enter '0' to disable delay.",
        control: { type: "number", min: 0, step: 1 },
        path: "mySideBar.autoHide.sidebarDelay",
        onChanged: () => manager.autoHideFeature.updateSettings(),
        validationMessage: t("Enter a non-negative integer."),
        validate: value => Number.isSafeInteger(value) && value >= 0
    });

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Sidebar expand delay",
        desc: "The delay in milliseconds before the sidebar expands after hovering. Default is 200ms.",
        control: { type: "number", min: 0, step: 1 },
        path: "mySideBar.autoHide.sidebarExpandDelay",
        onChanged: () => manager.autoHideFeature.updateSettings(),
        validationMessage: t("Enter a non-negative integer."),
        validate: value => Number.isSafeInteger(value) && value >= 0
    });

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Expand/collapse animation speed",
        desc: "The speed of the sidebar expand/collapse animation in milliseconds.",
        control: { type: "number", min: 1, step: 1 },
        path: "mySideBar.autoHide.expandCollapseSpeed",
        validationMessage: t("Enter a positive integer."),
        validate: value => Number.isSafeInteger(value) && value > 0,
        onChanged: () => manager.autoHideFeature.updateSettings()
    });

    containerEl = containerEl.section("Appearance");

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Left sidebar maximum width",
        desc: "Specify the maximum width in pixels for the left sidebar when expanded",
        control: { type: "number", min: 1, step: 1 },
        path: "mySideBar.autoHide.leftSidebarMaxWidth",
        validationMessage: t("Enter a positive integer."),
        validate: value => Number.isSafeInteger(value) && value > 0,
        onChanged: () => manager.autoHideFeature.updateSettings()
    });

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Right sidebar maximum width",
        desc: "Specify the maximum width in pixels for the right sidebar when expanded",
        control: { type: "number", min: 1, step: 1 },
        path: "mySideBar.autoHide.rightSidebarMaxWidth",
        validationMessage: t("Enter a positive integer."),
        validate: value => Number.isSafeInteger(value) && value > 0,
        onChanged: () => manager.autoHideFeature.updateSettings()
    });
}

function renderRibbonSettings(containerEl: Fields, manager: SidebarManager) {
    const plugin = manager.plugin;
    const settings = plugin.settings.mySideBar.ribbon;

    fieldsFor(containerEl, settingsOf(plugin)).field({
        name: "Startup Display Delay",
        desc: "Delay in milliseconds before showing ribbon icons on startup. If 'My Plugins' is enabled, this acts as a buffer time added to the max plugin load delay.",
        control: { type: "number", min: 0, step: 1 },
        path: "mySideBar.ribbon.ribbonDisplayDelay",
        validationMessage: t("Enter a non-negative integer."),
        validate: value => Number.isSafeInteger(value) && value >= 0
    });

    const elements = Object.values(settings.elements).sort((a, b) => a.order - b.order);
    containerEl.parent.push({
        type: "list", heading: t("Drag to reorder"),
        emptyState: t("No ribbon elements found yet."),
        onReorder: observe(async (from, to) => {
            reorderSubset(elements, from, to);
            await manager.plugin.saveSettings();
            await manager.ribbonFeature.processRibbon();
        }),
        items: elements.map(el => ({
            name: el.name || el.id,
            render(row) {
                if (el.icon) renderIconLike(row.descEl, el.icon);
                row.addToggle(c => c.setValue(el.visible).onChange(observe(async value => {
                    if (el.visible !== value) await manager.ribbonFeature.toggleVisibility(el.id);
                })));
            }
        }))
    });
}

// Only reuse order slots from the visible subset. Rows from other groups stay put.
export function reorderSubset<T extends { order: number }>(rows: T[], from: number, to: number) {
    const slots = rows.map(item => item.order).sort((a, b) => a - b);
    rows.splice(to, 0, ...rows.splice(from, 1));
    rows.forEach((item, index) => item.order = slots[index]);
}

function renderSidebarTabsSettings(containerEl: Fields, manager: SidebarManager, refresh: () => void) {
    const settings = manager.plugin.settings.mySideBar.tabs;

    // Remove Contextual Bindings Top View, now integrated.

    // Main Layout controls
    containerEl.custom("Scan Current Layout", "Scan and apply", (row) => {
        row.addButton((btn) =>
            btn.setButtonText(t("Scan")).onClick(observe(async () => {
                await manager.tabsFeature.scanAndApply();
                refresh();
            }))
        );
    });

    containerEl.custom("Add New Group", "Create a new contextual group binding", (row) => {
        row.addButton((btn) =>
            btn.setButtonText(t("Add Group")).onClick(() => {
                new GroupModal(manager.app, manager, () =>
                    refresh()
                ).open();
            })
        );
    });

    const elements = Object.values(settings.elements).sort((a, b) => a.order - b.order);
    const bindings = settings.bindings || [];

    // Filter out Slave tabs from UI lists
    const slaveIds = bindings.map((b) => b.slaveId);

    const leftElements = elements.filter((e) => e.side === "left" && e.visible && !slaveIds.includes(e.id));
    const rightElements = elements.filter((e) => e.side === "right" && e.visible && !slaveIds.includes(e.id));
    const hiddenElements = elements.filter((e) => !e.visible && !slaveIds.includes(e.id));

    function tabs(title: string, entries: SidebarTabElement[]) {
        containerEl.parent.push({
            type: "list", heading: title, emptyState: t("No elements"),
            onReorder: observe(async (from, to) => {
                reorderSubset(entries, from, to);
                for (const { masterId, slaveId } of bindings) {
                    const master = settings.elements[masterId];
                    const slave = settings.elements[slaveId];
                    if (master && slave) slave.order = master.order + 0.01;
                }
                elements.sort((a, b) => a.order - b.order).forEach((el, i) => el.order = i);
                await manager.plugin.saveSettings();
                await manager.tabsFeature.applyLayout();
            }),
            items: entries.map(el => {
                const binding = bindings.find(b => b.masterId === el.id);
                const name = binding ? (binding.groupName || "Group") + " (" + binding.masterId + " + " + binding.slaveId + ")" : el.id;
                return {
                    name, aliases: [title, t("Sidebar Tabs")],
                    render(row) {
                        const icon = binding?.groupSvg || el.icon;
                        if (icon) renderIconLike(row.descEl, icon);
                        if (binding) {
                            let busy = false;
                            row.addButton(b => b.setButtonText(t("Unbind")).setDestructive().onClick(observe(async () => {
                                const { plugin } = manager;
                                const current = () => !plugin.settingsWriter.isClosed() &&
                                    plugin.settings.mySideBar.tabs === settings && settings.bindings === bindings &&
                                    bindings.includes(binding) && settings.elements[binding.masterId] === el;
                                if (busy || !current()) return;
                                busy = true;
                                b.setDisabled(true);
                                try {
                                    if (!await confirmAction(manager.app, t("Unbind this group?"), name,
                                        t("Unbind"), t("Cancel"), plugin.settingsWriter.signal) || !current()) return;
                                    await changeBinding(plugin, settings, () => {
                                        const slave = settings.elements[binding.slaveId];
                                        if (slave) {
                                            slave.visible = true;
                                            slave.side = el.side;
                                            slave.order = el.order + 0.5;
                                            Object.values(settings.elements).sort((a, b) => a.order - b.order)
                                                .forEach((item, idx) => item.order = idx);
                                        }
                                        settings.bindings.splice(settings.bindings.indexOf(binding), 1);
                                    });
                                    if (plugin.settingsWriter.isClosed()) return;
                                    const leaves = manager.contextualFeature.findLeavesByType(binding.masterId);
                                    leaves.forEach(l => manager.contextualFeature.restoreVisuals(l, binding.masterId));
                                    await manager.tabsFeature.applyLayout();
                                    if (!plugin.settingsWriter.isClosed()) refresh();
                                } finally {
                                    busy = false;
                                    b.setDisabled(false);
                                }
                            })));
                        } else {
                            row.addDropdown(c => c.addOptions({left: t("Left Sidebar"), right: t("Right Sidebar"), hidden: t("Hidden")})
                                .setValue(el.visible ? el.side : "hidden")
                                .onChange(observe(async value => {
                                    await manager.tabsFeature.updateTab(el.id, value === "hidden"
                                        ? { visible: false }
                                        : { side: value as "left" | "right", visible: true });
                                    refresh();
                                })));
                        }
                    }
                };
            })
        });
    }
    tabs(t("Left Sidebar"), leftElements);
    tabs(t("Right Sidebar"), rightElements);
    tabs(t("Hidden"), hiddenElements);
}
