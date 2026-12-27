import { afterEach, expect, it, vi } from "vitest";
import { Platform } from "obsidian";
import { normalizeSettings } from "../src/settings";
import { AutoHideFeature } from "../src/sidebar/features/auto-hide";

afterEach(() => { Platform.isMobile = false; vi.unstubAllGlobals(); });

function setup(pinned = false, sync = true) {
    vi.useFakeTimers();
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    const containerEl = document.body.createDiv();
    Object.defineProperty(containerEl, "clientWidth", {value:1000});
    containerEl.getBoundingClientRect = () => ({left:0, right:1000, width:1000, top:0, bottom:800} as DOMRect);
    function side(collapsed: boolean) {
        return {containerEl: containerEl.createDiv(), collapsed,
            expand: vi.fn(function(this: any) { this.collapsed = false; }),
            collapse: vi.fn(function(this: any) { this.collapsed = true; })};
    }
    const left = side(!pinned), right = side(true);
    let layout = () => {};
    const editor = containerEl.createDiv();
    const workspace = { containerEl, leftSplit:left, rightSplit:right, leftRibbon:{containerEl:containerEl.createDiv()},
        layoutReady:true, on: (_: string, cb: () => void) => { layout = cb; return {}; }, offref: vi.fn() };
    const settings = normalizeSettings();
    const prefs = settings.mySideBar.autoHide;
    Object.assign(prefs,{overlayMode:true, syncLeftRight:sync, sidebarExpandDelay:60, sidebarDelay:200});
    const feature = new AutoHideFeature({workspace} as any,{settings} as any);
    feature.onload();
    const move = (x: number, el = editor) => el.dispatchEvent(new MouseEvent("mousemove",{clientX:x,clientY:210,bubbles:true}));
    const enter = (el: HTMLElement) => el.dispatchEvent(new MouseEvent("mouseenter"));
    const leave = (el: HTMLElement, to = editor) => el.dispatchEvent(new MouseEvent("mouseleave",{relatedTarget:to}));
    return {left,right,prefs,feature,editor,move,enter,leave,layout:()=>layout()};
}

it("leaves a pinned side docked when its peer opens, respecting the delay on editor clicks", () => {
    const {left,right,feature,editor,move,enter,leave} = setup(true);
    move(999);
    vi.advanceTimersByTime(100);
    expect(right.collapsed).toBe(false);
    expect(left.expand).not.toHaveBeenCalled();
    expect(left.containerEl.hasClass("wa-hover-overlay")).toBe(false);
    expect(right.containerEl.hasClass("wa-hover-overlay")).toBe(true);
    enter(right.containerEl);
    leave(right.containerEl);
    editor.click();
    vi.advanceTimersByTime(190);
    expect(right.collapsed).toBe(false);
    vi.advanceTimersByTime(15);
    expect(right.collapsed).toBe(true);
    expect(left.collapsed).toBe(false);
    feature.onunload();
});

it("cancels stale linked timers when crossing sides or editing a sidebar search", () => {
    const {left,right,feature,move,enter,leave} = setup();
    move(0);
    vi.advanceTimersByTime(100);
    enter(left.containerEl);
    leave(left.containerEl);
    enter(right.containerEl);
    vi.advanceTimersByTime(220);
    expect(right.collapsed).toBe(false);
    const search = right.containerEl.createEl("input");
    search.focus();
    leave(right.containerEl);
    vi.advanceTimersByTime(220);
    expect(right.collapsed).toBe(false);
    search.blur();
    vi.advanceTimersByTime(220);
    expect(right.collapsed && left.collapsed).toBe(true);
    feature.onunload();
});

it("ignores popup edges, aborted hovers and manual overrides, and unloads cleanly", () => {
    const {left,right,feature,move,layout} = setup(false,false);
    move(0,document.body.createDiv({cls:"modal-container"}));
    vi.advanceTimersByTime(100);
    expect(left.collapsed).toBe(true);
    move(0);
    vi.advanceTimersByTime(26);
    move(520);
    vi.advanceTimersByTime(100);
    expect(left.collapsed).toBe(true);
    move(0);
    vi.advanceTimersByTime(25);
    left.expand(); layout();
    left.collapse(); layout();
    vi.advanceTimersByTime(120);
    expect(left.collapsed).toBe(true);
    move(999);
    vi.advanceTimersByTime(100);
    expect(right.collapsed).toBe(false);
    feature.onunload();
    expect(right.collapsed).toBe(true);
    expect(right.containerEl.className).toBe("");
    expect(right.containerEl.style.getPropertyValue("--wa-sidebar-limit")).toBe("");
    move(0);
    vi.advanceTimersByTime(300);
    expect(left.collapsed).toBe(true);
});

it("applies a zero delay, respects a disabled peer and releases width overrides immediately", () => {
    const {left,right,feature,move,prefs,enter,leave} = setup();
    prefs.leftSidebar = false;
    prefs.sidebarDelay = 0;
    feature.updateSettings();
    move(999);
    vi.advanceTimersByTime(100);
    expect(left.collapsed).toBe(true);
    expect(left.containerEl.style.getPropertyValue("--wa-sidebar-limit")).toBe("");
    enter(right.containerEl);
    leave(right.containerEl);
    vi.advanceTimersByTime(1);
    expect(right.collapsed).toBe(true);
    feature.onunload();
});

it("does not take over touch drawers on mobile", () => {
    Platform.isMobile = true;
    const {move,right,feature} = setup();
    move(999);
    vi.advanceTimersByTime(200);
    expect(right.expand).not.toHaveBeenCalled();
    feature.onunload();
});

it("returns temporary docks to native layout when overlay mode is turned off", () => {
    const {feature,prefs,left,right,move} = setup(true);
    move(999);
    vi.advanceTimersByTime(100);
    expect(right.containerEl.hasClass("wa-hover-overlay")).toBe(true);
    prefs.overlayMode = false;
    feature.updateSettings();
    expect(right.containerEl.hasClass("wa-hover-overlay")).toBe(false);
    expect(left.collapsed || right.collapsed).toBe(false);
    prefs.rightSidebar = false;
    feature.updateSettings();
    expect(right.collapsed).toBe(true);
    expect(left.collapsed).toBe(false);
    feature.onunload();
    expect(left.collapsed).toBe(false);
});

it("keeps an open dock available through a menu and cancels old work on re-enable", () => {
    const {left,feature,move,enter,leave} = setup(false,false);
    move(1);
    vi.advanceTimersByTime(100);
    enter(left.containerEl);
    const menu = document.body.createDiv({cls:"menu"});
    leave(left.containerEl,menu);
    move(5,menu);
    vi.advanceTimersByTime(260);
    expect(left.collapsed).toBe(false);
    document.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(260);
    expect(left.collapsed).toBe(true);
    move(1);
    feature.onunload();
    feature.onload();
    vi.advanceTimersByTime(100);
    expect(left.expand).toHaveBeenCalledTimes(1);
    feature.onunload();
});

it("pauses an existing close timer when the pointer crosses a gap to a menu", () => {
    const {left,feature,move,enter,leave} = setup(false,false);
    move(1);
    vi.advanceTimersByTime(100);
    enter(left.containerEl);
    leave(left.containerEl);
    vi.advanceTimersByTime(50);
    const menu = document.body.createDiv({cls:"menu"});
    move(420,menu);
    vi.advanceTimersByTime(280);
    expect(left.collapsed).toBe(false);
    move(440);
    vi.advanceTimersByTime(201);
    expect(left.collapsed).toBe(true);
    feature.onunload();
});

it("preserves a manual pin when settings change during a pending hover", () => {
    const {left, right, feature, move, layout, prefs} = setup();
    move(999);
    vi.advanceTimersByTime(20);
    left.expand();
    layout();
    prefs.rightSidebar = false;
    feature.updateSettings();
    vi.advanceTimersByTime(400);
    expect(right.expand).not.toHaveBeenCalled();
    expect(left.collapsed).toBe(false);
    expect(left.containerEl.hasClass("wa-hover-overlay")).toBe(false);
    feature.onunload();
    expect(left.collapse).not.toHaveBeenCalled();
});

it("cancels pending hovers when the user starts a drag or leaves the window", () => {
    const {left, right, feature, move, editor} = setup();
    move(1);
    editor.dispatchEvent(new MouseEvent("mousemove",{clientX:1,clientY:100,bubbles:true,buttons:1}));
    vi.advanceTimersByTime(100);
    move(999);
    document.dispatchEvent(new MouseEvent("mouseleave"));
    vi.advanceTimersByTime(100);
    expect(left.expand).not.toHaveBeenCalled();
    expect(right.expand).not.toHaveBeenCalled();
    feature.onunload();
});
