import type { WorkspaceLeaf } from "obsidian";

// WorkspaceItem.parent is public. The sidebar's descendants, header DOM and
// split percentages are optional host details, especially during restoration.
interface SplitDetails {
    children?: unknown[];
    containerEl?: HTMLElement;
    tabHeaderContainerEl?: HTMLElement;
    dimension?: number;
    setDimension?: (value: number) => void;
}

function read<T>(operation: () => T): T | undefined {
    try { return operation(); }
    catch { return undefined; }
}

export function splitContainer(split: unknown) {
    return read(() => {
        const el = (split as SplitDetails)?.containerEl;
        return el?.nodeType === 1 && typeof el.addClass === "function" ? el : undefined;
    });
}

export function tabHeader(leaf: WorkspaceLeaf, viewType: string) {
    return read(() => {
        const container = (leaf.parent as SplitDetails)?.tabHeaderContainerEl;
        const headers = container?.querySelectorAll<HTMLElement>(".workspace-tab-header[data-type]");
        return headers && Array.from(headers).find(header => header.dataset.type === viewType);
    });
}

export function visitSplitLeaves(root: unknown, callback: (leaf: WorkspaceLeaf) => void) {
    const seen = new Set<unknown>();
    function visit(item: unknown) {
        if (!item || typeof item !== "object" || seen.has(item)) return;
        seen.add(item);
        if (read(() => typeof (item as WorkspaceLeaf).view?.getViewType === "function")) {
            callback(item as WorkspaceLeaf);
            return;
        }
        const children = read(() => (item as SplitDetails).children);
        if (Array.isArray(children)) children.forEach(visit);
    }
    visit(root);
}

export function splitDimension(leaf: WorkspaceLeaf) {
    const size = read(() => (leaf.parent as SplitDetails)?.dimension);
    return typeof size === "number" && Number.isFinite(size) ? size : undefined;
}

export function restoreSplit(leaf: WorkspaceLeaf, master: WorkspaceLeaf | undefined, ratio = 50) {
    const parent = leaf.parent;
    const container = splitContainer(parent);
    if (!container) return;
    container.addClass("contextual-split-hidden-header");
    const size = Number.isFinite(ratio) ? Math.min(90, Math.max(10, Math.round(ratio))) : 50;
    try {
        const pane = parent as SplitDetails;
        const children = (parent.parent as SplitDetails)?.children;
        if (typeof pane.setDimension !== "function" || !Array.isArray(children)) return;
        const sibling = (master?.parent && children.includes(master.parent) && master.parent !== parent
            ? master.parent : children.find(child => child !== parent)) as SplitDetails | undefined;
        pane.setDimension(size);
        if (typeof sibling?.setDimension === "function") sibling.setDimension(100 - size);
    } catch (error) {
        console.warn("Workspace Assistant could not restore the split size", error);
    }
}
