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

// The host reads the manifest when it registers the settings tab. Translate
// only this instance's in-memory labels and leave the installed file alone.
export function localizePluginInfo(plugin: obsidian.Plugin): void {
    const { manifest } = plugin;
    const { name, description } = manifest;
    const title = t("Workspace Assistant");
    if (title === name || name !== en["Workspace Assistant"]) return;
    // An immutable host manifest should still allow the settings tab to load.
    if (!Reflect.set(manifest, "name", title)) return;
    const summary = t("Workspace Assistant description");
    const translated = description === en["Workspace Assistant description"]
        && Reflect.set(manifest, "description", summary);
    plugin.register(() => {
        if (manifest.name === title) Reflect.set(manifest, "name", name);
        if (translated && manifest.description === summary) Reflect.set(manifest, "description", description);
    });
}
