import type AssistantPlugin from "../../main";

type Module = {
    onload(): void | Promise<void>;
    onunload(): void;
};

/** Keep the final toggle if multiple edits share a save or arrive during startup. */
export function moduleToggle(
    owner: AssistantPlugin,
    current: () => { enabled: boolean },
    feature: Module,
    available: () => boolean = () => true
): (enabled: boolean) => Promise<void> {
    let revision = 0;
    let applied = current().enabled;
    let running = Promise.resolve();
    return async (enabled) => {
        const requested = ++revision;
        current().enabled = enabled;
        await owner.saveSettings();
        const update = running.then(async () => {
            if (owner.settingsWriter.isClosed() || !available() || requested !== revision ||
                current().enabled !== enabled || applied === enabled) return;
            if (enabled) await feature.onload();
            else feature.onunload();
            applied = enabled;
        });
        running = update.catch(() => undefined);
        return update;
    };
}
