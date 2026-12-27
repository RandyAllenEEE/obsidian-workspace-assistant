import { afterEach, expect, it, vi } from "vitest";
import type { Plugin } from "obsidian";
import manifest from "../manifest.json";
import { localizePluginInfo, t } from "../src/i18n/helpers";
import en from "../src/i18n/locales/en";
import zh from "../src/i18n/locales/zh";

const { getLanguage, locale } = vi.hoisted(() => ({
    getLanguage: vi.fn(() => "zh"), locale: vi.fn(() => "en")
}));
vi.mock("obsidian", () => ({ getLanguage, moment: { locale } }));

afterEach(() => {
    getLanguage.mockReset();
    locale.mockReset();
    localStorage.removeItem("language");
});

function load() {
    const current = { ...manifest };
    const cleanup: Array<() => void> = [];
    localizePluginInfo({ manifest: current, register: (fn: () => void) => cleanup.push(fn) } as Plugin);
    return { current, unload: () => cleanup.forEach(fn => fn()) };
}

it.each(["zh", "zh-CN", "ZH_hans", "zh-TW"])("translates only runtime display metadata in %s", language => {
    getLanguage.mockReturnValue(language);
    const { current, unload } = load();
    expect(current).toEqual({ ...manifest, name: "工作区助手", description: zh["Workspace Assistant description"] });
    expect(current.description).toContain("最近文件");
    expect(t("Workspace Assistant Settings")).toBe("工作区助手设置");
    unload();
    expect(current).toEqual(manifest);
});

it.each(["en", "en-GB", "de", "zhx"])("preserves the English manifest for %s", language => {
    getLanguage.mockReturnValue(language);
    locale.mockReturnValue("zh-cn");
    localStorage.setItem("language", "zh");
    const { current, unload } = load();
    expect(current).toEqual(manifest);
    expect(t("Workspace Assistant")).toBe("Workspace Assistant");
    unload();
    expect(current).toEqual(manifest);
});

it("uses the saved interface language if the host language API fails", () => {
    getLanguage.mockImplementation(() => { throw Error("unavailable"); });
    localStorage.setItem("language", "zh");
    const { current, unload } = load();
    expect(current.name).toBe("工作区助手");
    current.description = "Updated by another component";
    unload();
    expect(current).toEqual({ ...manifest, description: "Updated by another component" });
});

it("keeps the two catalogs in sync including the plugin description and placeholders", () => {
    expect(en["Workspace Assistant description"]).toBe(manifest.description);
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const tokens = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, value] of Object.entries(en)) {
        const translated = zh[key as keyof typeof zh];
        expect(translated?.trim(), key).toBeTruthy();
        expect(tokens(translated), key).toEqual(tokens(value));
    }
});

it("does not overwrite an existing host translation or require writable metadata", () => {
    getLanguage.mockReturnValue("zh");
    const register = vi.fn();
    const renamed = { ...manifest, name: "Custom name" };
    localizePluginInfo({ manifest: renamed, register } as unknown as Plugin);
    expect(renamed.name).toBe("Custom name");
    const frozen = Object.freeze({ ...manifest });
    localizePluginInfo({ manifest: frozen, register } as unknown as Plugin);
    expect(frozen).toEqual(manifest);
    expect(register).not.toHaveBeenCalled();
});

it("falls back to the locale when language and storage are unavailable", () => {
    getLanguage.mockReturnValue("");
    locale.mockReturnValue("zh-cn");
    const read = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw Error("blocked"); });
    try {
        expect(t("Workspace Assistant")).toBe("工作区助手");
        expect(t("Unknown key")).toBe("Unknown key");
    } finally {
        read.mockRestore();
    }
});
