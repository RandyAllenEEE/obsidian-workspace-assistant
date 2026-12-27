import { TAbstractFile, TFolder, type View } from "obsidian";

// Adapted from Hide Folders 1.6.1 (MIT). Obsidian exposes the leaves but not
// the file explorer's virtual rows. Keep the optional contract local to a view.
interface Row { file?: TAbstractFile }
interface Explorer extends View {
    getSortedFolderItems(folder: TFolder): Row[];
    requestSort?(): void;
    sort?(): void;
    fileItems?: object;
    revealInFolder?(file: TAbstractFile): void;
    tree?: {
        selectedDoms?: Set<Row>;
        focusedItem?: Row | null;
        deselectItem?(row: Row): void;
        setFocusedItem?(row: null): void;
    };
}

export interface FilterHandle {
    refresh(): void;
    dispose(): void;
}

function intercept<K extends "getSortedFolderItems" | "revealInFolder">(
    view: Explorer, key: K, wrap: (original: NonNullable<Explorer[K]>) => NonNullable<Explorer[K]>
) {
    const descriptor = Object.getOwnPropertyDescriptor(view, key);
    const original = view[key]!;
    // Resolve inherited methods at call time so third-party sorting still works.
    const current = () => descriptor ? original : Object.getPrototypeOf(view)[key] ?? original;
    const replacement = wrap(((...args: unknown[]) => current().apply(view, args)) as NonNullable<Explorer[K]>);
    view[key] = replacement;
    return () => {
        if (view[key] !== replacement) return;
        if (descriptor) Object.defineProperty(view, key, descriptor);
        else Reflect.deleteProperty(view, key);
    };
}

export function filterExplorer(
    target: View, matches: (path: string) => boolean, fallback: () => void
): FilterHandle | undefined {
    const view = target as Explorer;
    if (typeof view.getSortedFolderItems !== "function") return;
    const sort = typeof view.requestSort === "function" ? view.requestSort :
        view.fileItems && typeof view.sort === "function" ? view.sort : undefined;
    if (!sort) return;

    const restore: Array<() => void> = [];
    let active = true;
    const hidden = (file: TAbstractFile) => {
        for (let folder = file instanceof TFolder ? file : file.parent;
            folder && !folder.isRoot(); folder = folder.parent) {
            if (matches(folder.path)) return true;
        }
        return false;
    };
    function detach() {
        active = false;
        for (const undo of restore.splice(0).reverse()) undo();
    }
    function disable() {
        if (!active) return;
        detach();
        // Do not re-enter sorting while Obsidian is still enumerating children.
        queueMicrotask(fallback);
    }
    try {
        restore.push(intercept(view, "getSortedFolderItems", original => folder => {
            const rows = original(folder);
            if (!active) return rows;
            if (!Array.isArray(rows) || rows.some(row => typeof row?.file?.path !== "string")) {
                disable();
                return rows;
            }
            return rows.filter(({file}) => !(file instanceof TFolder && matches(file.path)));
        }));
        if (typeof view.revealInFolder === "function") {
            restore.push(intercept(view, "revealInFolder", original => file => {
                if (!active || !file || !hidden(file)) return original(file);
            }));
        }
    } catch {
        detach();
        return;
    }

    return {
        refresh() {
            if (!active) return;
            try {
                const tree = view.tree;
                tree?.selectedDoms?.forEach(item => {
                    if (item.file && hidden(item.file)) tree.deselectItem?.(item);
                });
                if (tree?.focusedItem?.file && hidden(tree.focusedItem.file)) tree.setFocusedItem?.(null);
                sort.call(view);
            } catch {
                disable();
            }
        },
        dispose() {
            detach();
            try { sort.call(view); } catch { /* A closed or incompatible leaf may no longer sort. */ }
        }
    };
}

// Quick Explorer renders menus outside the explorer leaf. Anchor the root only
// while rows are hidden, and restore the menu's own position when done.
export function anchorMenu(menu: HTMLElement) {
    const doc = menu.ownerDocument;
    const { top, bottom } = menu.style;
    const bar = doc.querySelector(".status-bar")?.getBoundingClientRect();
    const gap = bar?.height ? Math.max(0, (doc.defaultView?.innerHeight ?? 0) - bar.top) : 0;
    menu.style.top = "";
    menu.style.bottom = gap + "px";
    return () => { menu.style.top = top; menu.style.bottom = bottom; };
}
