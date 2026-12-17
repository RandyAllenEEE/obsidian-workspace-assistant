import { expect, test, vi } from "vitest";
import type AssistantPlugin from "../src/main";
import { moduleToggle } from "../src/utils/settings/module-toggle";

test("rapid module switches apply only the final requested state and cannot revive an unloaded plugin", async () => {
    const flags = { enabled: true };
    let stopped = false;
    const owner = {
        saveSettings: async () => {},
        settingsWriter: { isClosed: () => stopped }
    } as unknown as AssistantPlugin;
    const feature = { onload: vi.fn(), onunload: vi.fn() };
    const change = moduleToggle(owner, () => flags, feature);
    await Promise.all([change(false), change(true), change(false)]);
    expect(feature.onunload).toHaveBeenCalledOnce();
    expect(feature.onload).not.toHaveBeenCalled();
    const pending = change(true);
    stopped = true;
    await pending;
    expect(feature.onload).not.toHaveBeenCalled();
});

test("a pending parent toggle cannot suppress a child shutdown", async () => {
    const flags = { enabled: true };
    const owner = {
        saveSettings: async () => {},
        settingsWriter: { isClosed: () => false }
    } as unknown as AssistantPlugin;
    const feature = { onload: vi.fn(), onunload: vi.fn() };
    const change = moduleToggle(owner, () => flags, feature, () => false);
    await change(false);
    expect(feature.onunload).toHaveBeenCalledOnce();
});

test("live state follows retained edits when the disk write fails", async () => {
    const flags = { enabled: true };
    const owner = {
        saveSettings: async () => { throw new Error("disk"); },
        settingsWriter: { isClosed: () => false }
    } as unknown as AssistantPlugin;
    const feature = { onload: vi.fn(), onunload: vi.fn() };
    await expect(moduleToggle(owner, () => flags, feature)(false)).rejects.toThrow("disk");
    expect(flags.enabled).toBe(false);
    expect(feature.onunload).toHaveBeenCalledOnce();
});
