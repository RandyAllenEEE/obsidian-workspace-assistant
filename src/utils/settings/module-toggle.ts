import type AssistantPlugin from "../../main";

type Module = {
    onload(): void | Promise<void>;
    onunload(): void;
    syncFeatures?(): void | Promise<void>;
};

// A refreshed settings page can replace all its closures while a module is starting.
const states = new WeakMap<Module, { revision: number; applied: boolean; running: Promise<void> }>();

/** Keep the final toggle if multiple edits share a save or arrive during startup. */
export function moduleToggle(
    owner: AssistantPlugin,
    current: () => { enabled: boolean },
    feature: Module,
    available: () => boolean = () => true
): (enabled: boolean) => Promise<void> {
    const state = states.get(feature) ?? { revision: 0, applied: current().enabled, running: Promise.resolve() };
    states.set(feature, state);
    return async (enabled) => {
        if (owner.settingsWriter.isClosed()) return;
        const requested = ++state.revision;
        current().enabled = enabled;
        try {
            await owner.saveSettings();
        } finally {
            // Keep the live state in sync with retained in-memory edits even on a failed save.
            // The save error still propagates to the UI and the next flush retries the disk write.
            const update = state.running.then(async () => {
                if (owner.settingsWriter.isClosed() || requested !== state.revision ||
                    current().enabled !== enabled || (enabled && !available())) return;
                if (state.applied === enabled) {
                    if (enabled) await feature.syncFeatures?.();
                    return;
                }
                if (enabled) await feature.onload();
                else feature.onunload();
                state.applied = enabled;
            });
            state.running = update.catch(() => undefined);
            await update;
        }
    };
}
