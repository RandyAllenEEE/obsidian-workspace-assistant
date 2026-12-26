import type { Fields } from "./searchable-settings";

export function createToggledSubSection(
    refresh: () => void,
    containerEl: Fields,
    key: string,
    isEnabled: () => boolean,
    onToggle: (enabled: boolean) => Promise<void>,
    renderBody: (el: Fields) => void
) {
    const group = containerEl.section(key, false);
    group.field(
        key,
        undefined,
        { type: "toggle" },
        isEnabled,
        async (value) => {
            await onToggle(value);
            refresh();
        }
    );
    if (isEnabled()) renderBody(group);
}
