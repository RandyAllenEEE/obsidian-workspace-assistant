import * as obsidian from "obsidian";
import en from "./locales/en";
import zh from "./locales/zh";

export function interfaceLanguage(): string {
    try {
        const api = obsidian as typeof obsidian & { getLanguage?: () => string };
        const language = api.getLanguage?.();
        if (language) return language;
    } catch {
        // Older Obsidian versions may not expose the language API.
    }
    try {
        return globalThis.localStorage?.getItem("language") || "";
    } catch {
        return "";
    }
}

export function t(str: string): string {
    const key = str as keyof typeof en;

    const language = interfaceLanguage() || obsidian.moment?.locale?.() || "en";
    const locale: Partial<typeof en> = /^zh(?:[-_]|$)/i.test(language) ? zh : en;
    return locale[key] || en[key] || str;
}
