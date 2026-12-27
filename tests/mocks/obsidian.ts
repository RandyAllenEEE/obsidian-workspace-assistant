export type EventRef = { id?: string };
export type WorkspaceLeaf = any;
export type WorkspaceItem = any;
export type WorkspaceSplit = any;
export type WorkspaceRibbon = any;
export type PluginManifest = {
    id: string;
    name: string;
    description?: string;
    isDesktopOnly?: boolean;
};

type Listener = (...args: any[]) => void;

export const Platform = {
    isMobile: false
};

export const moment = {
    locale: () => "en"
};

export class App {
    workspace: any;
    vault: any;
}

export const normalizePath = (path: string) => path.replace(/\\/g, "/");
export const Keymap = { isModEvent: (event: MouseEvent) => event.ctrlKey || event.metaKey ? "tab" : false };
export const setTooltip = (el: HTMLElement, text: string) => { el.title = text; };

export class TFolder {
    constructor(public path: string, public parent: TFolder | null = null) {}
    isRoot() { return this.path === "/"; }
}

export class MarkdownView {}

export class TFile {
    constructor(public path: string) {}
    get name() { return this.path.split("/").pop()!; }
    get basename() { return this.name.replace(/\.[^.]+$/, ""); }
    get extension() { return this.name.split(".").pop(); }
}

export class ItemView {
    contentEl = document.createElement("div");
    app: any;
    constructor(public leaf: WorkspaceLeaf) { this.app = leaf.app; }
}

export class Plugin {
    app: any;
    manifest = { id: "obsidian-workspace-assistant" };
    private data: any = null;

    constructor(app?: any) {
        this.app = app;
    }

    addRibbonIcon(icon: string, title: string, callback: Listener) {
        const button = document.createElement("button");
        button.setAttribute("aria-label", title);
        button.dataset.icon = icon;
        button.addEventListener("click", callback);
        document.body.appendChild(button);
        return button;
    }

    addStatusBarItem() {
        const item = document.createElement("div");
        item.addClass("status-bar-item");
        item.setText = (text: string) => { item.textContent = text; };
        document.body.appendChild(item);
        return item;
    }

    registerDomEvent(target: EventTarget, type: string, callback: Listener) {
        target.addEventListener(type, callback as EventListener);
    }

    addCommand() { }
    addSettingTab() { }
    async loadData() { return this.data; }
    async saveData(data: any) { this.data = data; }
}

export class PluginSettingTab {
    app: any;
    plugin: any;
    containerEl = document.createElement("div");

    constructor(app: any, plugin: any) {
        this.app = app;
        this.plugin = plugin;
    }
}

class ChainableComponent {
    inputEl: HTMLInputElement | HTMLTextAreaElement = document.createElement("input");
    setValue(value: string) { this.inputEl.value = value; return this; }
    getValue() { return this.inputEl.value; }
    setPlaceholder(_value: string) { return this; }
    setButtonText(_value: string) { return this; }
    setCta() { return this; }
    setDestructive() { return this; }
    onChange(_callback: Listener) { return this; }
    onClick(_callback: Listener) { return this; }
    addOption(_value: string, _label: string) { return this; }
}

export class ToggleComponent extends ChainableComponent { }
export class DropdownComponent extends ChainableComponent { }
export class TextComponent extends ChainableComponent {
    constructor(el?: HTMLElement) { super(); el?.appendChild(this.inputEl); }
}
export class TextAreaComponent extends ChainableComponent {
    inputEl = document.createElement("textarea");
    constructor(el?: HTMLElement) { super(); el?.appendChild(this.inputEl); }
}
export class ButtonComponent extends ChainableComponent {
    buttonEl = document.createElement("button");
    constructor(container?: HTMLElement) { super(); container?.appendChild(this.buttonEl); }
    setDisabled(value: boolean) { this.buttonEl.disabled = value; return this; }
    onClick(callback: Listener) { this.buttonEl.onclick = callback; return this; }
    setButtonText(value: string) { this.buttonEl.textContent = value; return this; }
    setClass(value: string) { this.buttonEl.classList.add(value); return this; }
}

export class Setting {
    settingEl = document.createElement("div");
    infoEl = document.createElement("div");
    controlEl = document.createElement("div");

    constructor(containerEl?: HTMLElement) {
        this.settingEl.appendChild(this.infoEl);
        this.settingEl.appendChild(this.controlEl);
        containerEl?.appendChild(this.settingEl);
    }

    setName(_value: string) { return this; }
    setDesc(_value: string) { return this; }
    setHeading() { return this; }
    addToggle(callback: (component: ToggleComponent) => void) {
        callback(new ToggleComponent());
        return this;
    }
    addDropdown(callback: (component: DropdownComponent) => void) {
        callback(new DropdownComponent());
        return this;
    }
    addText(callback: (component: TextComponent) => void) {
        callback(new TextComponent());
        return this;
    }
    addTextArea(callback: (component: TextAreaComponent) => void) {
        callback(new TextAreaComponent());
        return this;
    }
    addButton(callback: (component: ButtonComponent) => void) {
        callback(new ButtonComponent(this.controlEl));
        return this;
    }
    then(callback: (setting: Setting) => void) {
        callback(this);
        return this;
    }
}

export class Modal {
    contentEl = document.createElement("div");
    app: any;

    constructor(app: any) {
        this.app = app;
    }

    setTitle(title: string) { this.contentEl.setAttribute("aria-label", title); return this; }
    open() { }
    close() { }
}

export class Notice {
    constructor(public message: string) { }
}

export function setIcon(el: HTMLElement | Element, icon: string) {
    el.setAttribute("data-icon", icon);
}

export function debounce<T extends (...args: any[]) => any>(fn: T, timeout: number, immediate?: boolean): T {
    let timer: number | null = null;
    let first = true;

    return function (this: any, ...args: any[]) {
        if (immediate && first) {
            first = false;
            return fn.apply(this, args);
        }
        if (timer !== null) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
            timer = null;
            first = true;
            fn.apply(this, args);
        }, timeout);
    } as T;
}
