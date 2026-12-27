import { afterEach, expect, it, vi } from "vitest";
import { Platform } from "obsidian";
import { PluginsManager } from "../src/plugins/manager";
import { LoadingMethod, normalizeSettings } from "../src/settings";

afterEach(() => { Platform.isMobile = false; });

it.each([LoadingMethod.long, LoadingMethod.instant, LoadingMethod.disabled])(
    "reschedules only pending plugins when switching from short to %s on mobile", async rule => {
        Platform.isMobile = true;
        vi.useFakeTimers();
        const settings = normalizeSettings();
        const prefs = settings.myPlugins;
        prefs.dualConfigs = false;
        prefs.desktop.shortDelaySeconds = 2;
        prefs.desktop.delayBetweenPlugins = 0;
        prefs.desktop.plugins = { foo: { startupType: LoadingMethod.short }, running: { startupType: LoadingMethod.short } };
        prefs.mobile = structuredClone(prefs.desktop);
        prefs.mobile.longDelaySeconds = 5;
        prefs.mobile.plugins.foo.startupType = rule;
        prefs.mobile.plugins.running.startupType = LoadingMethod.instant;
        const plugins = {
            manifests: { foo: { id: "foo", name: "Foo" }, running: { id: "running", name: "Running" } },
            plugins: { running: { _loaded: true } }, enabledPlugins: new Set(),
            enablePlugin: vi.fn(), enablePluginAndSave: vi.fn(), disablePluginAndSave: vi.fn()
        };
        const manager = new PluginsManager({ plugins } as any, { settings, manifest: { id: "wa" } } as any);
        await manager.onload();
        await vi.advanceTimersByTimeAsync(100);
        expect(manager.pendingTimeouts.has("foo")).toBe(true);
        prefs.dualConfigs = true;
        const change = manager.refreshDeviceConfiguration();
        await vi.advanceTimersByTimeAsync(2500);
        await change;
        expect(plugins.enablePlugin).not.toHaveBeenCalled();
        expect(plugins.enablePluginAndSave.mock.calls).toEqual(rule === LoadingMethod.instant ? [["foo"]] : []);
        await vi.advanceTimersByTimeAsync(5000);
        expect(plugins.enablePlugin.mock.calls).toEqual(rule === LoadingMethod.long ? [["foo"]] : []);
        expect(plugins.disablePluginAndSave).not.toHaveBeenCalled();
        manager.onunload();
    }
);

it("applies the last profile once after rapid changes and cancels pending starts on unload", async () => {
    Platform.isMobile = true;
    vi.useFakeTimers();
    const settings = normalizeSettings();
    const prefs = settings.myPlugins;
    prefs.desktop.plugins = { foo: { startupType: LoadingMethod.short } };
    prefs.desktop.shortDelaySeconds = 2;
    prefs.mobile = structuredClone(prefs.desktop);
    prefs.mobile.plugins.foo.startupType = LoadingMethod.long;
    prefs.mobile.longDelaySeconds = 8;
    const plugins = {
        manifests: { foo: { id:"foo", name:"Foo" } }, plugins: {}, enabledPlugins: new Set(),
        enablePlugin: vi.fn(), enablePluginAndSave: vi.fn(), disablePluginAndSave: vi.fn()
    };
    const manager = new PluginsManager({plugins} as any, {settings, manifest:{id:"wa"}} as any);
    await manager.onload();
    await vi.advanceTimersByTimeAsync(200);
    for (const dual of [true,false,true,false]) {
        prefs.dualConfigs = dual;
        await manager.refreshDeviceConfiguration();
        await vi.advanceTimersByTimeAsync(100);
    }
    expect(manager.pendingTimeouts.size).toBe(1);
    await vi.advanceTimersByTimeAsync(1700);
    expect(plugins.enablePlugin).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(300);
    expect(plugins.enablePlugin.mock.calls).toEqual([["foo"]]);
    await manager.setPluginStartup("foo");
    manager.onunload();
    await vi.advanceTimersByTimeAsync(10000);
    expect(plugins.enablePlugin).toHaveBeenCalledOnce();
    expect(manager.pendingTimeouts.size).toBe(0);
});
