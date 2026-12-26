import { ButtonComponent } from "obsidian";
// Based on Recent Files 1.7.10 by Tony Grosinger (GPL-3.0).
// Adapted for Workspace Assistant in December 2026. See THIRD_PARTY_NOTICES.md.
import { ItemView, Keymap, Menu, Notice, setIcon, setTooltip, type TFile, type WorkspaceLeaf } from "obsidian";
import { t } from "../../../i18n/helpers";
import { handleChange } from "../../../utils/settings/lifecycle";
import { RECENT_VIEW } from "../../types";
import type { RecentFilesManager } from "./manager";
import type { List } from "./history";

type DragManager = {
    dragFile(event: DragEvent, file: TFile): unknown;
    onDragStart(event: DragEvent, data: unknown): void;
};

export class RecentFilesView extends ItemView {
    private readonly rows = new Map<string, HTMLElement>();
    private listEl?: HTMLElement;
    private lastList?: List;

    constructor(leaf: WorkspaceLeaf, private readonly recent: RecentFilesManager) {
        super(leaf);
        this.icon = "clock";
    }

    getViewType() { return RECENT_VIEW; }
    getDisplayText() { return t("Recent files"); }
    getIcon() { return "clock"; }

    async onOpen() {
        this.contentEl.addClass("wa-recent");
        this.render();
    }

    async onClose() {
        this.rows.clear();
        this.contentEl.empty();
        this.listEl = undefined;
    }

    onPaneMenu(menu: Menu, source: string) {
        this.addClear(menu, this.recent.list);
        super.onPaneMenu(menu, source);
    }

    private addClear(menu: Menu, list: List) {
        menu.addItem(item => item.setIcon("list-x").setTitle(t("Clear current list")).onClick(() => {
            this.recent.clear(list);
        }));
    }

    render() {
        const { contentEl, recent } = this;
        const list = recent.list;
        const scroll = this.lastList === list ? this.listEl?.scrollTop ?? 0 : 0;
        this.lastList = list;
        this.rows.clear();
        contentEl.empty();
        if (!recent.available) return;
        if (recent.settings.trackOpened && recent.settings.trackEdited) {
            const buttons = contentEl.createDiv({ cls: "wa-recent-switch" });
            buttons.setAttribute("role", "group");
            buttons.setAttribute("aria-label", t("Recent files"));
            for (const id of ["opened", "edited"] as const) {
                const button = new ButtonComponent(buttons)
                    .setButtonText(t(id === "opened" ? "Recently opened" : "Recently edited")).buttonEl;
                button.type = "button";
                button.dataset.list = id;
                button.setAttribute("aria-pressed", String(id === list));
                button.onclick = () => {
                    recent.select(id);
                    contentEl.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
                };
            }
        }
        const body = this.listEl = contentEl.createDiv({ cls: "wa-recent-list" });
        for (const path of recent.data[list]) {
            const file = recent.file(path);
            if (file) this.renderRow(body, list, file);
        }
        if (!this.rows.size) {
            body.createDiv({ cls: "wa-recent-empty", text: t(list === "opened" ? "No recently opened files" : "No recently edited files") });
        }
        body.scrollTop = scroll;
        this.highlight();
    }

    highlight() {
        const path = this.app.workspace.getActiveFile()?.path;
        this.rows.forEach((el, key) => el.toggleClass("is-active", key === path));
    }

    private renderRow(body: HTMLElement, list: List, file: TFile) {
        const { path } = file;
        const row = body.createDiv({ cls: "tree-item nav-file wa-recent-row" });
        const title = row.createDiv({ cls: "tree-item-self nav-file-title is-clickable" });
        this.rows.set(path, title);
        const open = (event: MouseEvent | KeyboardEvent, tab = false) => handleChange(async () => {
            const target = this.recent.file(path);
            if (!target) {
                this.recent.remove(path, list);
                new Notice(t("File no longer exists."));
                return;
            }
            await this.app.workspace.getLeaf(tab ? "tab" : Keymap.isModEvent(event)).openFile(target);
        });
        title.tabIndex = 0;
        title.setAttribute("role", "link");
        title.createDiv({ cls: "tree-item-inner nav-file-title-content", text: file.basename });
        if (file.extension && file.extension !== "md") title.createDiv({ cls: "nav-file-tag", text: file.extension });
        setTooltip(title, path);
        title.onclick = event => { if (event.button === 0) open(event); };
        title.onkeydown = event => {
            if (event.key === "Enter") open(event);
        };
        title.onmousedown = event => {
            if (event.button !== 1) return;
            event.preventDefault();
            open(event, true);
        };
        title.onmouseenter = event => this.app.workspace.trigger("hover-link", {
            event, source: RECENT_VIEW, hoverParent: this.leaf, targetEl: title, linktext: path
        });
        title.oncontextmenu = event => {
            event.preventDefault();
            const menu = new Menu();
            menu.addItem(item => item.setTitle(t("Open in new tab")).setIcon("file-plus").onClick(() => open(event, true)));
            this.app.workspace.trigger("file-menu", menu, file, "link-context-menu");
            menu.addSeparator();
            menu.addItem(item => item.setTitle(t("Remove from list")).setIcon("x").onClick(() => this.recent.remove(path, list)));
            this.addClear(menu, list);
            menu.showAtMouseEvent(event);
        };
        const drag = (this.app as typeof this.app & { dragManager?: DragManager }).dragManager;
        if (typeof drag?.dragFile === "function" && typeof drag.onDragStart === "function") {
            title.draggable = true;
            title.ondragstart = event => {
                try {
                    drag.onDragStart(event, drag.dragFile(event, file));
                } catch {
                    event.preventDefault();
                }
            };
        }

        const remove = new ButtonComponent(row).setClass("clickable-icon").setClass("wa-recent-remove").buttonEl;
        remove.type = "button";
        remove.setAttribute("aria-label", t("Remove from list"));
        setIcon(remove, "x");
        remove.onclick = () => this.recent.remove(path, list);
    }
}
