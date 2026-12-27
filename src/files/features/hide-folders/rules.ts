import type { Vault } from "obsidian";

export const modes = { exact: "", prefix: "startsWith::", suffix: "endsWith::" };
export type Mode = keyof typeof modes;
export function splitRule(raw: string): { mode: Mode; value: string } {
    const mode = (["prefix", "suffix"] as const).find(m => raw.toLowerCase().startsWith(modes[m].toLowerCase())) ?? "exact";
    return { mode, value: raw.slice(modes[mode].length) };
}

export function parseRules(text: string, insensitive: boolean): string[] | null {
    const seen = new Set<string>();
    const rules: string[] = [];
    for (const line of text.split(/\r\n?|\n/)) {
        if (!line.trim()) continue;
        const { mode, value } = splitRule(line.trim());
        const name = value.trim();
        const id = modes[mode] + (insensitive ? name.toLowerCase() : name);
        if (!name || name.includes("::") || seen.has(id)) return null;
        seen.add(id);
        rules.push(modes[mode] + name);
    }
    return rules;
}

// One matcher for native rows, DOM fallback and Quick Explorer. Preserve the
// original path suffix behavior for rules that contain more than one segment.
export function folderMatcher(rules: string[], insensitive: boolean) {
    const normalize = (value: string) => insensitive ? value.toLowerCase() : value;
    const compiled = rules.map(raw => splitRule(normalize(raw.trim())))
        .map(({mode, value}) => ({mode, value: value.trim()})).filter(rule => rule.value);
    return (path: string) => {
        const name = "/" + normalize(path);
        return compiled.some(({mode, value}) => {
            if (mode === "prefix") return name.includes("/" + value);
            return name.endsWith(mode === "suffix" ? value : "/" + value);
        });
    };
}

// Match folder segments literally, even for names like "a.b" or "[docs]".
export function ignoreFilter(rule: string, insensitive: boolean) {
    const { mode, value } = splitRule(rule);
    const escaped = Array.from(value.trim(), c => {
        if (insensitive && c.toLowerCase() !== c.toUpperCase())
            return "[" + c.toLowerCase() + c.toUpperCase() + "]";
        return c.replace(/[.*+?^{}()|[\]\\]/g, "\\$&");
    }).join("");
    const before = mode === "suffix" ? "[^/]*" : "";
    const after = mode === "prefix" ? "[^/]*" : "";
    return "/(?:^|/)" + before + escaped + after + "(?:/|$)/";
}

export function mergeFilters(existing: string[], owned: string[], wanted: string[]) {
    const filters = existing.slice();
    const nextOwned: string[] = [];
    for (const value of new Set(owned)) {
        const index = filters.indexOf(value);
        if (index < 0) continue;
        if (wanted.includes(value)) nextOwned.push(value);
        else filters.splice(index, 1);
    }
    for (const value of wanted) {
        if (filters.includes(value)) continue;
        filters.push(value);
        nextOwned.push(value);
    }
    return { filters, owned: nextOwned };
}

function strings(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(v => typeof v === "string");
}

// The public Vault API does not expose the exclusion-list preference.
export async function syncFilters(vault: Vault, owned: string[], wanted: string[]): Promise<string[]> {
    const key = "userIgnoreFilters";
    const api = vault as Vault & {
        getConfig?(name: string): unknown;
        setConfig?(name: string, values: string[]): unknown;
    };
    const raw = api.getConfig?.(key);
    if (!strings(raw) || !strings(owned)) throw new Error("Unknown exclusion list");
    const existing = raw.slice();
    const next = mergeFilters(existing, owned, wanted);
    const same = (a: unknown, b: string[]) => strings(a) && a.length === b.length && a.every((v, i) => v === b[i]);
    if (!same(existing, next.filters)) {
        if (typeof api.setConfig !== "function" || !same(api.getConfig?.(key), existing))
            throw new Error("Cannot update exclusions");
        await api.setConfig(key, next.filters.slice());
        if (!same(api.getConfig?.(key), next.filters)) throw new Error("Exclusion update not applied");
    }
    return next.owned;
}
