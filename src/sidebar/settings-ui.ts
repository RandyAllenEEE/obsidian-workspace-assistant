import { observe, handleChange } from "../utils/settings/lifecycle";
import { fieldsFor, settingsOf } from "../utils/settings/fields";
import { rows, type Target } from "../setting-rows";
import {
    Setting,
    setIcon,
    ToggleComponent,
    DropdownComponent,
    TextComponent,
    TextAreaComponent,
    ButtonComponent,
    Notice
} from "obsidian";
import { SidebarManager } from "./manager";
import { t } from "../i18n/helpers";
import { SidebarTabElement, SidebarBinding } from "../settings";
import { RibbonElement } from "./types";
import { DEFAULT_MY_SIDEBAR_SETTINGS } from "../settings";
import { GroupModal } from "./group-modal";
import { renderIconLike } from "../utils/icon";

export function renderSidebarSettings(containerEl: Target, manager: SidebarManager, refresh: () => void) {
    // 1. Auto Hide Sub-menu
    createToggledSubSection(
        refresh,
        containerEl,
        "Auto Hide",
        () => manager.plugin.settings.mySideBar?.autoHide?.enabled ?? true,
        async (enabled) => {
            if (!manager.plugin.settings.mySideBar.autoHide)
                manager.plugin.settings.mySideBar.autoHide = { ...DEFAULT_MY_SIDEBAR_SETTINGS.autoHide };
            manager.plugin.settings.mySideBar.autoHide.enabled = enabled;
            await manager.plugin.saveSettings();
            if (manager.plugin.settingsWriter.isClosed() || manager.plugin.settings.mySideBar.autoHide.enabled !== enabled) return;
            if (enabled) manager.autoHideFeature.onload();
            else manager.autoHideFeature.onunload();
        },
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
        async (enabled) => {
            if (!manager.plugin.settings.mySideBar.ribbon)
                manager.plugin.settings.mySideBar.ribbon = { ...DEFAULT_MY_SIDEBAR_SETTINGS.ribbon };
            manager.plugin.settings.mySideBar.ribbon.enabled = enabled;
            await manager.plugin.saveSettings();
            if (manager.plugin.settingsWriter.isClosed() || manager.plugin.settings.mySideBar.ribbon.enabled !== enabled) return;
            if (enabled) await manager.ribbonFeature.onload();
            else manager.ribbonFeature.onunload();
        },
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
        async (enabled) => {
            if (!manager.plugin.settings.mySideBar.tabs)
                manager.plugin.settings.mySideBar.tabs = { ...DEFAULT_MY_SIDEBAR_SETTINGS.tabs };
            manager.plugin.settings.mySideBar.tabs.enabled = enabled;
            await manager.plugin.saveSettings();
            if (manager.plugin.settingsWriter.isClosed() || manager.plugin.settings.mySideBar.tabs.enabled !== enabled) return;
            if (enabled) {
                await manager.tabsFeature.onload();
                if (!manager.plugin.settingsWriter.isClosed() && manager.plugin.settings.mySideBar.tabs.enabled) manager.contextualFeature.onload();
            } else {
                manager.contextualFeature.onunload();
                manager.tabsFeature.onunload();
            }
        },
        (contentEl) => {
            renderSidebarTabsSettings(contentEl, manager, refresh);
        }
    );
}

function createToggledSubSection(
    refresh: () => void,
    containerEl: Target,
    key: string,
    isEnabled: () => boolean,
    onToggle: (enabled: boolean) => void,
    renderBody: (el: Target) => void
) {
    const title = t(key);
    if ("field" in containerEl) {
        const group = containerEl.section(key, false);
        group.field(
            key,
            undefined,
            { type: "toggle" },
            isEnabled,
            async (value) => {
                await onToggle(value);
                refresh();
            }
        );
        if (isEnabled()) renderBody(group);
        return;
    }
    const details = containerEl.createEl("details", { cls: "assistant-module-frame" });
    // Keep closed by default

    const summary = details.createEl("summary", { cls: "assistant-settings-section-header" });

    const titleEl = summary.createEl("span");
    titleEl.innerText = title;

    // Toggle
    const toggleContainer = summary.createEl("span");
    toggleContainer.addEventListener("click", (e) => e.stopPropagation());

    new ToggleComponent(toggleContainer).setValue(isEnabled()).onChange((value) => {
        handleChange(() => onToggle(value));
    });

    const content = details.createEl("div");

    if (isEnabled()) {
        renderBody(content);
    } else {
        content.createEl("div", { text: t("Feature is disabled."), cls: "setting-item-description" });
    }
}

function renderAutoHideSettings(containerEl: Target, manager: SidebarManager) {
    const plugin = manager.plugin;


    // BASIC SETTINGS
    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Left sidebar hover",
        desc: "Enables the expansion and collapsing of the left sidebar on hover.",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.leftSidebar"
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Right sidebar hover",
        desc: "Enables the expansion and collapsing of the right sidebar on hover. Only collapses the right panel unless you have a right ribbon.",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.rightSidebar"
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Sync left and right",
        desc: "If enabled, hovering over the right sidebar will also expand the left sidebar at the same time, and vice versa. (Left and Right sidebar must both be enabled above)",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.syncLeftRight"
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Overlay mode",
        desc: "When enabled, sidebars will slide over the main content without affecting the layout. When disabled, sidebars will expand by pushing content.",
        control: { type: "toggle" },
        path: "mySideBar.autoHide.overlayMode",
        onChanged: value => { document.body.toggleClass("sidebar-overlay-mode", value); }
    });

    if ("field" in containerEl) containerEl = containerEl.section("Behavior");
    else
        rows(containerEl).custom("Behavior", undefined, (row) => {
            row.setHeading();
        });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Left sidebar pixel trigger",
        desc: "Specify the number of pixels from the left edge of the editor that will trigger the left sidebar to open on hover (must be greater than 0)",
        control: { type: "text" },
        path: "mySideBar.autoHide.leftSideBarPixelTrigger",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) > 0
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Right sidebar pixel trigger",
        desc: "Specify the number of pixels from the right edge of the editor that will trigger the right sidebar to open on hover (must be greater than 0)",
        control: { type: "text" },
        path: "mySideBar.autoHide.rightSideBarPixelTrigger",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) > 0
    });

    if ("field" in containerEl) containerEl = containerEl.section("Timing");
    else
        rows(containerEl).custom("Timing", undefined, (row) => {
            row.setHeading();
        });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Sidebar collapse delay",
        desc: "The delay in milliseconds before the sidebar collapses after the mouse has left. Enter '0' to disable delay.",
        control: { type: "text" },
        path: "mySideBar.autoHide.sidebarDelay",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) >= 0
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Sidebar expand delay",
        desc: "The delay in milliseconds before the sidebar expands after hovering. Default is 200ms.",
        control: { type: "text" },
        path: "mySideBar.autoHide.sidebarExpandDelay",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) >= 0
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Expand/collapse animation speed",
        desc: "The speed of the sidebar expand/collapse animation in milliseconds.",
        control: { type: "text" },
        path: "mySideBar.autoHide.expandCollapseSpeed",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) > 0,
        onChanged: () => manager.autoHideFeature.updateCSSVariables()
    });

    if ("field" in containerEl) containerEl = containerEl.section("Appearance");
    else
        rows(containerEl).custom("Appearance", undefined, (row) => {
            row.setHeading();
        });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Left sidebar maximum width",
        desc: "Specify the maximum width in pixels for the left sidebar when expanded",
        control: { type: "text" },
        path: "mySideBar.autoHide.leftSidebarMaxWidth",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) > 0,
        onChanged: () => manager.autoHideFeature.updateCSSVariables()
    });

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Right sidebar maximum width",
        desc: "Specify the maximum width in pixels for the right sidebar when expanded",
        control: { type: "text" },
        path: "mySideBar.autoHide.rightSidebarMaxWidth",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) > 0,
        onChanged: () => manager.autoHideFeature.updateCSSVariables()
    });
}

function renderRibbonSettings(containerEl: Target, manager: SidebarManager) {
    if (!("field" in containerEl)) containerEl.empty();
    const plugin = manager.plugin;
    const settings = plugin.settings.mySideBar.ribbon;

    fieldsFor(rows(containerEl), settingsOf(plugin)).field({
        name: "Startup Display Delay",
        desc: "Delay in milliseconds before showing ribbon icons on startup. If 'My Plugins' is enabled, this acts as a buffer time added to the max plugin load delay.",
        control: { type: "text", placeholder: "1000" },
        path: "mySideBar.ribbon.ribbonDisplayDelay",
        fromStorage: String,
        toStorage: value => parseInt(value),
        validate: value => parseInt(value) >= 0
    });

    if ("field" in containerEl)
        containerEl.custom(
            "Drag to reorder",
            "Drag to reorder ribbon icons. Click eye icon to toggle visibility.",
            (row) => renderIcons(row.settingEl.createDiv({ cls: "workspace-native-list" }))
        );
    else void manager.ribbonFeature.processRibbon().then(() => renderIcons(containerEl));
    function renderIcons(containerEl: HTMLElement) {
        const elements = Object.values(settings.elements).sort((a, b) => a.order - b.order);

        const info = containerEl.createEl("div", { cls: "setting-item-description" });
        info.style.marginBottom = "10px";
        info.innerText = t("Drag to reorder ribbon icons. Click eye icon to toggle visibility.");

        const rowsContainer = containerEl.createEl("div");
        rowsContainer.addClass("statusbar-organizer-rows-container");

        if (elements.length === 0) {
            rowsContainer.createEl("div", { text: t("No ribbon elements found yet.") });
            return;
        }

        elements.forEach((el) => {
            renderRibbonRow(rowsContainer, el, manager, elements);
        });
    }
}

function renderRibbonRow(
    container: HTMLElement,
    el: RibbonElement,
    manager: SidebarManager,
    allElements: RibbonElement[]
) {
    // Legacy row style for Ribbon
    const rowEntry = container.createEl("div");
    rowEntry.addClass("statusbar-organizer-row");
    rowEntry.style.gridTemplateColumns = "2em 1fr 2em";
    if (!el.visible) rowEntry.addClass("statusbar-organizer-row-hidden");
    rowEntry.setAttribute("data-ribbon-id", el.id);

    // Handle
    const handle = rowEntry.createEl("span");
    handle.addClass("statusbar-organizer-row-handle");
    handle.addEventListener("mousedown", (e) =>
        handleRibbonDrag(e, rowEntry, el, manager, container, allElements)
    );

    // Name
    const nameContainer = rowEntry.createEl("span", { cls: "statusbar-organizer-row-title" });
    nameContainer.style.display = "flex";
    nameContainer.style.alignItems = "center";
    nameContainer.style.gap = "8px";
    if (el.icon) {
        const iconSpan = nameContainer.createEl("span");
        renderIconLike(iconSpan, el.icon);
        const svg = iconSpan.querySelector("svg");
        if (svg) {
            svg.setAttribute("width", "16");
            svg.setAttribute("height", "16");
            svg.style.verticalAlign = "middle";
        }
    }
    nameContainer.createEl("span", { text: el.name || el.id });

    // Vis
    const visBtn = rowEntry.createEl("span", { cls: "statusbar-organizer-row-visibility" });
    visBtn.style.cursor = "pointer";
    setIcon(visBtn, el.visible ? "eye" : "eye-off");
    visBtn.addEventListener("click", async () => {
        await manager.ribbonFeature.toggleVisibility(el.id);
        if (manager.plugin.settings.mySideBar.ribbon.elements[el.id].visible) {
            rowEntry.removeClass("statusbar-organizer-row-hidden");
            setIcon(visBtn, "eye");
        } else {
            rowEntry.addClass("statusbar-organizer-row-hidden");
            setIcon(visBtn, "eye-off");
        }
    });
}

function handleRibbonDrag(
    e: MouseEvent,
    row: HTMLElement,
    el: RibbonElement,
    manager: SidebarManager,
    container: HTMLElement,
    allElements: RibbonElement[]
) {
    e.preventDefault();
    const startY = e.clientY;
    const startIndex = Array.from(container.children).indexOf(row);
    let newIndex = startIndex;

    const onMouseMove = (moveEvent: MouseEvent) => {
        const currentY = moveEvent.clientY;
        const siblings = Array.from(container.children) as HTMLElement[];
        const rowHeight = row.offsetHeight;

        const delta = Math.round((currentY - startY) / rowHeight);
        newIndex = Math.max(0, Math.min(siblings.length - 1, startIndex + delta));

        siblings.forEach((sibling, index) => {
            if (sibling === row) return;
            if (index === newIndex) {
                if (startIndex < newIndex) sibling.after(row);
                else sibling.before(row);
            }
        });
    };

    const onMouseUp = async () => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);

        if (newIndex !== startIndex) {
            allElements.splice(startIndex, 1);
            allElements.splice(newIndex, 0, el);
            allElements.forEach((item, index) => {
                manager.plugin.settings.mySideBar.ribbon.elements[item.id].order = index;
            });
            await manager.plugin.saveSettings();
            await manager.ribbonFeature.processRibbon();
        }
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
}

// --- SIDEBAR TABS UI ---

function renderSidebarTabsSettings(containerEl: Target, manager: SidebarManager, refresh?: () => void) {
    if (!("field" in containerEl)) containerEl.empty();
    const settings = manager.plugin.settings.mySideBar.tabs;

    // Remove Contextual Bindings Top View, now integrated.

    // Main Layout controls
    rows(containerEl).custom("Scan Current Layout", "Scan and apply", (row) => {
        row.addButton((btn) =>
            btn.setButtonText(t("Scan")).onClick(async () => {
                await manager.tabsFeature.scanAndApply();
                "field" in containerEl ? refresh?.() : renderSidebarTabsSettings(containerEl, manager);
            })
        );
    });

    rows(containerEl).custom("Add New Group", "Create a new contextual group binding", (row) => {
        row.addButton((btn) =>
            btn.setButtonText(t("Add Group")).onClick(() => {
                new GroupModal(manager.app, manager, () =>
                    "field" in containerEl ? refresh?.() : renderSidebarTabsSettings(containerEl, manager)
                ).open();
            })
        );
    });

    if ("field" in containerEl) {
        containerEl.custom(
            "Manage placement of sidebar tabs (like File Explorer, Search).",
            undefined,
            (row) => renderTabLists(row.settingEl.createDiv({ cls: "workspace-native-list" }), manager),
            [t("Left Sidebar"), t("Right Sidebar"), t("Hidden")]
        );
    } else renderTabLists(containerEl, manager);
}
function renderTabLists(containerEl: HTMLElement, manager: SidebarManager) {
    const settings = manager.plugin.settings.mySideBar.tabs;
    const elements = Object.values(settings.elements).sort((a, b) => a.order - b.order);
    const bindings = settings.bindings || [];

    // Filter out Slave tabs from UI lists
    const slaveIds = bindings.map((b) => b.slaveId);

    const leftElements = elements.filter((e) => e.side === "left" && e.visible && !slaveIds.includes(e.id));
    const rightElements = elements.filter((e) => e.side === "right" && e.visible && !slaveIds.includes(e.id));
    const hiddenElements = elements.filter((e) => !e.visible && !slaveIds.includes(e.id));

    renderTabGroup(containerEl, t("Left Sidebar"), leftElements, manager);
    renderTabGroup(containerEl, t("Right Sidebar"), rightElements, manager);
    renderTabGroup(containerEl, t("Hidden"), hiddenElements, manager);
}

function redrawTabList(container: HTMLElement, manager: SidebarManager) {
    const list = container.closest<HTMLElement>(".workspace-native-list");
    if (list) {
        list.empty();
        renderTabLists(list, manager);
    } else if (container.parentElement) {
        renderSidebarTabsSettings(container.parentElement, manager);
    }
}

function renderTabGroup(
    container: HTMLElement,
    title: string,
    groupElements: SidebarTabElement[],
    manager: SidebarManager
) {
    if (groupElements.length === 0 && title !== t("Hidden")) return;

    const heading = container.createEl("div", {
        cls: "setting-item setting-item-heading",
        text: title
    });
    heading.style.color = "var(--text-success)";

    if (groupElements.length === 0) {
        const emptyEl = container.createEl("div", { text: t("No elements"), cls: "setting-item-description" });
        emptyEl.style.marginBottom = "20px";
        emptyEl.style.fontStyle = "italic";
        return;
    }

    const listContainer = container.createDiv();

    groupElements.forEach((el) => {
        renderTabRow(listContainer, el, manager);
    });
}

function renderTabRow(container: HTMLElement, el: SidebarTabElement, manager: SidebarManager) {
    const row = container.createEl("div", { cls: "setting-item" });
    row.style.borderTop = "none";
    row.style.borderBottom = "1px solid var(--background-modifier-border)";
    row.style.display = "flex"; // Ensure flex
    row.style.alignItems = "center"; // Vertical alignment
    row.setAttribute("data-tab-id", el.id); // Critical for reordering logic

    // Check if this is a master of a group
    const settings = manager.plugin.settings.mySideBar.tabs;
    const bindings = settings.bindings || [];
    const binding = bindings.find((b) => b.masterId === el.id);

    // Handle (Now on the left)
    const handle = row.createEl("span");
    handle.addClass("statusbar-organizer-row-handle");
    handle.style.marginRight = "8px"; // Spacing
    handle.style.flexShrink = "0";
    handle.style.alignSelf = "center"; // Fix vertical alignment
    handle.addEventListener("mousedown", (e) => handleTabDrag(e, row, el, manager, container));

    // Icon
    const iconToUse = binding && binding.groupSvg ? binding.groupSvg : el.icon;
    if (iconToUse) {
        const iconSpan = row.createEl("span");
        iconSpan.style.display = "flex";
        iconSpan.style.alignItems = "center";
        iconSpan.style.marginRight = "8px";
        iconSpan.style.color = "var(--text-muted)";
        iconSpan.style.flexShrink = "0";
        iconSpan.style.alignSelf = "center"; // Fix vertical alignment

        renderIconLike(iconSpan, iconToUse);
        const svg = iconSpan.querySelector("svg");
        if (svg) {
            svg.setAttribute("width", "16");
            svg.setAttribute("height", "16");
        }
    }

    // Info (Name)
    const info = row.createEl("div", { cls: "setting-item-info" });
    info.style.alignSelf = "center"; // Ensure vertical centering

    let displayName = el.id;
    if (binding) {
        const namePart = binding.groupName ? binding.groupName : "Group";
        displayName = `${namePart} (${binding.masterId} + ${binding.slaveId})`;
    }

    info.createEl("div", { cls: "setting-item-name", text: displayName });

    const control = row.createEl("div", { cls: "setting-item-control" });

    if (binding) {
        // Unbind Button
        new ButtonComponent(control)
            .setButtonText(t("Unbind"))
            .setWarning()
            .onClick(observe(async () => {
                // Restore Logic
                const index = bindings.indexOf(binding);
                if (index > -1) {
                    const master = settings.elements[binding.masterId];
                    const slave = settings.elements[binding.slaveId];

                    if (slave && master) {
                        slave.visible = true;
                        slave.side = master.side;
                        slave.order = master.order + 0.5;

                        const all = Object.values(settings.elements).sort((a, b) => a.order - b.order);
                        all.forEach((item, idx) => (item.order = idx));
                    }

                    bindings.splice(index, 1);
                    settings.bindings = bindings;

                    await manager.plugin.saveSettings();

                    // Fixed: Use contextualFeature
                    const leaves = manager.contextualFeature.findLeavesByType(binding.masterId);
                    leaves.forEach((l) => manager.contextualFeature.restoreVisuals(l, binding.masterId));

                    await manager.tabsFeature.applyLayout();

                    // Re-render
                    redrawTabList(container, manager);
                }
            }));
    } else {
        // Dropdown
        new DropdownComponent(control)
            .addOption("left", t("Left Sidebar"))
            .addOption("right", t("Right Sidebar"))
            .addOption("hidden", t("Hidden"))
            .setValue(el.visible ? el.side : "hidden")
            .onChange(async (value) => {
                if (value === "hidden") {
                    await manager.tabsFeature.updateTab(el.id, { visible: false });
                } else {
                    await manager.tabsFeature.updateTab(el.id, { side: value as "left" | "right", visible: true });
                }
                redrawTabList(container, manager);
            });
    }
}

function handleTabDrag(
    e: MouseEvent,
    row: HTMLElement,
    el: SidebarTabElement,
    manager: SidebarManager,
    container: HTMLElement
) {
    e.preventDefault();
    const startY = e.clientY;
    const startIndex = Array.from(container.children).indexOf(row);
    let newIndex = startIndex;

    const onMouseMove = (moveEvent: MouseEvent) => {
        const currentY = moveEvent.clientY;
        const siblings = Array.from(container.children) as HTMLElement[];
        const rowHeight = row.offsetHeight;

        const delta = Math.round((currentY - startY) / rowHeight);
        newIndex = Math.max(0, Math.min(siblings.length - 1, startIndex + delta));

        siblings.forEach((sibling, index) => {
            if (sibling === row) return;
            if (index === newIndex) {
                if (startIndex < newIndex) sibling.after(row);
                else sibling.before(row);
            }
        });
    };

    const onMouseUp = async () => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);

        if (newIndex !== startIndex) {
            const settings = manager.plugin.settings.mySideBar.tabs;

            // 1. Determine NEW visual order from DOM
            const siblings = Array.from(container.children) as HTMLElement[];
            // Filter only those representing IDs (they have data-tab-id)
            const orderedIds = siblings
                .map((s) => s.getAttribute("data-tab-id"))
                .filter((id) => id && settings.elements[id]);

            // 2. We only re-order the SUBSET of elements shown in this specific list (Layout Container)
            //    But we need to assign them 'global' orders.
            //    Strategy: Get the current orders of these elements, sort them to get the "slots" available.
            //    Then re-assign them based on the new visual sequence.

            if (orderedIds.length > 0) {
                const subsetElements = orderedIds.map((id) => settings.elements[id!]);
                const availableOrders = subsetElements.map((x) => x.order).sort((a, b) => a - b);

                // Apply new order
                orderedIds.forEach((id, idx) => {
                    if (id) {
                        settings.elements[id].order = availableOrders[idx];
                    }
                });
            }

            // 3. SLAVE FOLLOW MASTER
            //    Check if any binding needs sync
            const bindings = settings.bindings || [];
            bindings.forEach((b) => {
                const master = settings.elements[b.masterId];
                const slave = settings.elements[b.slaveId];
                if (master && slave) {
                    // Force slave to be just after master
                    slave.order = master.order + 0.01;
                }
            });

            // 4. Normalize ALL orders to clean integers/floats
            const all = Object.values(settings.elements).sort((a, b) => a.order - b.order);
            all.forEach((item, index) => (item.order = index));

            await manager.plugin.saveSettings();
            await manager.tabsFeature.applyLayout();
        }
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
}
