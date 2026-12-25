export type List = "opened" | "edited";
export interface RecentHistory {
    opened: string[];
    edited: string[];
    activeList: List;
}

export function emptyHistory(): RecentHistory {
    return { opened: [], edited: [], activeList: "edited" };
}

export function parseHistory(text: string): RecentHistory {
    const data = JSON.parse(text);
    const paths = (list: unknown) => Array.isArray(list) && list.every(p => typeof p === "string" && p.length > 0);
    if (!paths(data?.opened) || !paths(data?.edited) || !["opened", "edited"].includes(data.activeList)) {
        throw new Error("Invalid recent files history");
    }
    return { opened: data.opened, edited: data.edited, activeList: data.activeList };
}

export function record(history: RecentHistory, list: List, path: string, limit: number): boolean {
    const entries = history[list];
    if (entries[0] === path) return false;
    const index = entries.indexOf(path);
    if (index >= 0) entries.splice(index, 1);
    entries.unshift(path);
    if (entries.length > limit) entries.length = limit;
    return true;
}

// Map an entire subtree on folder moves. A missing destination removes the subtree.
export function remap(history: RecentHistory, oldPath: string, destination?: string): boolean {
    return transform(history, path => {
        if (path !== oldPath && !path.startsWith(oldPath + "/")) return path;
        return destination && destination + path.slice(oldPath.length);
    });
}

export function transform(history: RecentHistory, map: (path: string) => string | undefined, limit = Infinity): boolean {
    let changed = false;
    for (const list of ["opened", "edited"] as const) {
        const next = new Set<string>();
        for (const path of history[list]) {
            const value = map(path);
            if (value) next.add(value);
            if (next.size === limit) break;
        }
        const paths = Array.from(next);
        if (paths.length !== history[list].length || paths.some((p, i) => p !== history[list][i])) {
            history[list] = paths;
            changed = true;
        }
    }
    return changed;
}
