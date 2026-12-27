export const ignoredClasses = [
    "mod-clickable",
    "status-bar-item",
    "statusbar-organizer-hidden",
    "statusbar-organizer-element-hidden"
];

import { StatusBarElement } from "./types";

/**
 * Return list of status bar elements.
 * 
 * @returns {StatusBarElement[]}
 */
export function getStatusBarElements(statusBar: Element): StatusBarElement[] {
    const attribute = "data-statusbar-organizer-id";
    const children = Array.from(statusBar.children) as HTMLElement[];
    const reserved = new Map<string, HTMLElement>();
    const maxIndex = new Map<string, number>();

    // Keep every valid existing assignment, even when a plugin prepends a new item.
    for (const element of children) {
        const id = element.getAttribute(attribute);
        if (!id || reserved.has(id)) continue;
        const { name, index } = parseElementId(id);
        if (!Number.isSafeInteger(index) || index < 1 || id !== generateElementId(name, index)) continue;
        reserved.set(id, element);
        maxIndex.set(name, Math.max(index, maxIndex.get(name) ?? 0));
    }

    return children.map(element => {
        const id = element.getAttribute(attribute);
        if (id && reserved.get(id) === element) return { ...parseElementId(id), id, element };
        const name = Array.from(element.classList).filter(c => !ignoredClasses.includes(c)).join("-");
        const index = (maxIndex.get(name) ?? 0) + 1;
        maxIndex.set(name, index);
        const newId = generateElementId(name, index);
        element.setAttribute(attribute, newId);
        return { name, index, id: newId, element };
    });
}

/**
 * Generate an internal ID for a status bar element.
 * 
 * @param name 
 * @param index 
 * @returns 
 */
export function generateElementId(name: string, index: number): string {
    return `${name};${index}`;
}

/**
 * Deserialize an internal status bar ID into its parts.
 * 
 * @param id 
 * @returns 
 */
export function parseElementId(id: string): { name: string, index: number } {
    const parts = id.split(';');
    const index = Number.parseInt(parts.pop() as string);
    const name = parts.join(';');

    return {
        name: name,
        index: index
    };
}

export function generatePresetId(preset: string): string {
    return preset.replace(/-/g, '\\-').replace(/\s/g, '-');
}
