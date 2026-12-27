import { Platform, type App, type Workspace } from "obsidian";
import type AssistantPlugin from "../../main";
import { LifecycleScope } from "../../utils/lifecycle";
import { splitContainer } from "../split-compat";

type Side = {
    name: "left" | "right";
    dock: Workspace["leftSplit"];
    el: HTMLElement;
    inside: boolean;
    temporary: boolean;
    collapsed: boolean;
    openTimer?: number;
    closeTimer?: number;
    transition: number;
};

const popup = ".modal-container, .prompt, .menu, .popover, .suggestion-container";
const editable = "input, textarea, select, [contenteditable=true]";

export class AutoHideFeature {
    private readonly scope = new LifecycleScope();
    private sides: Side[] = [];
    private running = false;
    private ribbon?: HTMLElement;
    private bounds?: DOMRect;

    constructor(private readonly app: App, private readonly plugin: AssistantPlugin) {}

    private get settings() { return this.plugin.settings.mySideBar.autoHide; }

    private enabled(side: Side) {
        return side.name === "left" ? this.settings.leftSidebar : this.settings.rightSidebar;
    }

    onload() {
        if (this.running || Platform.isMobile || !this.settings.enabled) return;
        this.running = true;
        this.scope.reset();
        const token = this.scope.token();
        const { workspace } = this.app;
        const ready = () => {
            if (this.scope.isCurrent(token)) this.attach(workspace);
        };
        if (workspace.layoutReady) ready();
        else workspace.onLayoutReady(ready);
    }

    private attach(workspace: Workspace) {
        const { scope } = this;
        // Use the public dock API for state and actions. Only the element used
        // for hit testing and scoped styles is an optional host detail.
        for (const name of ["left", "right"] as const) {
            const dock = name === "left" ? workspace.leftSplit : workspace.rightSplit;
            const el = splitContainer(dock);
            if (!el) continue;
            const side: Side = { name, dock, el, collapsed: dock.collapsed,
                temporary: false, inside: false, transition: 0 };
            this.sides.push(side);
            scope.dom(el, "mouseenter", () => this.enter(side));
            scope.dom(el, "mouseleave", event => this.leave(side, event.relatedTarget));
            scope.dom(el, "focusin", () => this.cancelCloseGroup(side));
            scope.dom(el, "focusout", () => this.scheduleClose(side));
        }
        if (!this.sides.length) return;
        const root = workspace.containerEl;
        const doc = root.ownerDocument;
        this.ribbon = splitContainer(workspace.leftRibbon);
        const left = this.sides.find(side => side.name === "left");
        if (left && this.ribbon) {
            scope.dom(this.ribbon, "mouseenter", () => {
                this.enter(left);
                this.scheduleOpen(left);
            });
            scope.dom(this.ribbon, "mouseleave", e => this.leave(left, e.relatedTarget));
        }

        const measure = () => {
            this.bounds = root.getBoundingClientRect();
            this.updatePlacement();
        };
        measure();
        if (typeof ResizeObserver !== "undefined") {
            const resize = new ResizeObserver(measure);
            resize.observe(root);
            if (this.ribbon) resize.observe(this.ribbon);
            scope.add(() => resize.disconnect());
        }
        scope.event(workspace, workspace.on("layout-change", () => {
            for (const side of this.sides) this.syncNativeState(side);
        }));
        scope.dom(doc, "mousemove", event => this.onMove(event));
        scope.dom(doc, "mouseleave", () => {
            for (const side of this.sides) this.leave(side, null);
        });
        scope.dom(doc, "click", event => {
            const target = event.target as Element;
            if (target.closest?.(popup) || this.sides.some(s => s.el.contains(target))) return;
            for (const side of this.sides) this.leave(side, null);
        });
    }

    private syncNativeState(side: Side) {
        if (side.collapsed === side.dock.collapsed) return;
        // Native toggles, commands and workspace restoration take precedence.
        this.cancelTimers(side);
        side.collapsed = side.dock.collapsed;
        side.temporary = side.inside = false;
        side.transition++;
        side.el.removeClass("wa-hover-overlay");
    }

    private onMove(event: MouseEvent) {
        const rect = this.bounds;
        if (!rect) return;
        const target = event.target as Element;
        const inPopup = !!target.closest?.(popup);
        const blocked = event.buttons !== 0 || inPopup ||
            !this.app.workspace.containerEl.contains(target) ||
            event.clientY < rect.top || event.clientY > rect.bottom;
        for (const side of this.sides) {
            if (!this.enabled(side)) continue;
            this.syncNativeState(side);
            if (inPopup && side.closeTimer !== undefined) this.cancelCloseGroup(side);
            const left = side.name === "left";
            const distance = left ? event.clientX - rect.left : rect.right - event.clientX;
            const threshold = left ? this.settings.leftSideBarPixelTrigger : this.settings.rightSideBarPixelTrigger;
            const inRibbon = left && this.ribbon?.contains(target);
            if (!blocked && (inRibbon || (distance >= 0 && distance <= threshold))) {
                this.scheduleOpen(side);
            } else {
                this.cancelOpen(side);
                // A dock may open under a stationary pointer without mouseenter.
                if (side.temporary && !blocked && !side.inside && !side.el.contains(target)) {
                    this.scheduleClose(side);
                }
            }
        }
    }

    private enter(side: Side) {
        if (!this.enabled(side)) return;
        side.inside = true;
        this.cancelCloseGroup(side);
    }

    private leave(side: Side, target: EventTarget | null) {
        this.cancelOpen(side);
        side.inside = false;
        if ((target as Element | null)?.closest?.(popup)) return;
        this.scheduleClose(side);
    }

    private scheduleOpen(side: Side) {
        if (!this.enabled(side) || !side.dock.collapsed || side.openTimer !== undefined) return;
        side.openTimer = window.setTimeout(() => {
            side.openTimer = undefined;
            if (!this.enabled(side) || !side.dock.collapsed) return;
            this.cancelCloseGroup(side);
            for (const other of this.group(side)) {
                this.cancelOpen(other);
                if (other.dock.collapsed) this.setTemporary(other, true);
            }
        }, this.settings.sidebarExpandDelay);
    }

    private group(side: Side) {
        return this.settings.syncLeftRight && this.enabled(side)
            ? this.sides.filter(s => this.enabled(s)) : [side];
    }

    private cancelCloseGroup(side: Side) {
        for (const s of this.group(side)) {
            window.clearTimeout(s.closeTimer);
            s.closeTimer = undefined;
        }
    }

    private scheduleClose(side: Side) {
        if (!this.enabled(side)) return;
        const group = this.group(side);
        if (!group.some(s => s.temporary) || group.some(s => s.inside || s.closeTimer !== undefined)) return;
        side.closeTimer = window.setTimeout(() => {
            side.closeTimer = undefined;
            const current = this.group(side);
            const focus = side.el.ownerDocument.activeElement;
            if (current.some(s => s.inside || (s.el.contains(focus) && focus?.closest(editable)))) return;
            for (const s of current) {
                if (s.temporary) this.setTemporary(s, false);
            }
        }, this.settings.sidebarDelay);
    }

    private cancelOpen(side: Side) {
        window.clearTimeout(side.openTimer);
        side.openTimer = undefined;
    }

    private cancelTimers(side: Side) {
        this.cancelOpen(side);
        window.clearTimeout(side.closeTimer);
        side.closeTimer = undefined;
    }

    private setTemporary(side: Side, open: boolean) {
        const { dock, el } = side;
        const transition = ++side.transition;
        side.temporary = open;
        side.collapsed = !open;
        if (open) el.toggleClass("wa-hover-overlay", this.settings.overlayMode);
        const before = el.getAnimations?.() ?? [];
        if (open) dock.expand();
        else dock.collapse();

        // Only adjust new animations on this dock, never Element.animate or
        // unrelated theme animations. Keep overlays out of flow while closing.
        const pending: Promise<Animation>[] = [];
        for (const animation of el.getAnimations?.() ?? []) {
            if (before.includes(animation)) continue;
            try {
                const effect = animation.effect as KeyframeEffect | null;
                if (!effect?.getKeyframes().some(frame => "width" in frame || "transform" in frame)) continue;
                if (effect.getTiming().duration !== 0) effect.updateTiming({ duration: this.settings.expandCollapseSpeed });
                pending.push(animation.finished);
            } catch { /* Retain native timing on older webviews. */ }
        }
        const finish = () => {
            if (!open && transition === side.transition) el.removeClass("wa-hover-overlay");
        };
        if (pending.length) void Promise.allSettled(pending).then(finish);
        else finish();
    }

    private updatePlacement() {
        for (const side of this.sides) {
            const left = side.name === "left";
            const enabled = this.enabled(side);
            const limit = left ? this.settings.leftSidebarMaxWidth : this.settings.rightSidebarMaxWidth;
            side.el.toggleClass("wa-hover-enabled", enabled);
            side.el.toggleClass("wa-hover-overlay", enabled && side.temporary && this.settings.overlayMode);
            if (enabled) {
                side.el.style.setProperty("--wa-sidebar-limit", limit + "px");
                if (left) side.el.style.setProperty("--wa-ribbon-width", (this.ribbon?.offsetWidth ?? 0) + "px");
            } else this.clearStyle(side);
        }
    }

    private clearStyle(side: Side) {
        side.el.removeClass("wa-hover-enabled");
        side.el.removeClass("wa-hover-overlay");
        side.el.style.removeProperty("--wa-sidebar-limit");
        side.el.style.removeProperty("--wa-ribbon-width");
    }

    updateSettings() {
        for (const side of this.sides) {
            this.cancelTimers(side);
            if (!this.enabled(side)) {
                side.inside = false;
                if (side.temporary) this.setTemporary(side, false);
            }
        }
        this.updatePlacement();
        for (const side of this.sides) if (!side.inside) this.scheduleClose(side);
    }

    onunload() {
        if (!this.running) return;
        this.running = false;
        this.scope.dispose();
        for (const side of this.sides) {
            this.cancelTimers(side);
            if (side.temporary && !side.dock.collapsed) side.dock.collapse();
            side.transition++;
            this.clearStyle(side);
        }
        this.sides = [];
        this.ribbon = undefined;
    }
}
