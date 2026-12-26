import type { Fields } from "../searchable-settings";
import { observe } from "../utils/settings/lifecycle";
import { PluginsManager } from "./manager";
import { isLoadingMethod, LoadingMethod } from "../settings";
import { t } from "../i18n/helpers";

export function renderPluginsSettings(fields: Fields, manager: PluginsManager, refresh: (structure?: boolean) => void) {
    if (!manager.settings.enabled) return;
    const device = manager.deviceSettings;
    const options: Record<LoadingMethod, string> = {
        disabled: t("⛔ Disable plugin"), instant: t("⚡ Instant"),
        short: t("⌚ Short delay"), long: t("💤 Long delay")
    };
    fields.field("Separate desktop/mobile configuration",
        t("Enable this if you want to have different settings depending whether you're using a desktop or mobile device. All of the settings below can be configured differently on desktop and mobile. You're currently using the {device} settings.").replace("{device}", manager.device),
        {type: "toggle"}, () => manager.settings.dualConfigs, async value => {
            manager.settings.dualConfigs = value;
            await manager.refreshDeviceConfiguration();
            await manager.plugin.saveSettings();
            refresh();
        });

    for (const key of ["shortDelaySeconds", "longDelaySeconds"] as const) {
        fields.field(key === "shortDelaySeconds" ? "Short delay (seconds)" : "Long delay (seconds)", undefined,
            {type: "number", min: 0, step: 0.001, validate: value =>
                Number.isFinite(value) && value >= 0 ? undefined : t("Enter a non-negative delay.")},
            () => device[key], async value => {
                if (!Number.isFinite(value) || value < 0) return;
                device[key] = Number(value.toFixed(3));
                await manager.plugin.saveSettings();
            });
    }
    fields.field("Default startup type for new plugins", undefined,
        {type: "dropdown", options: {"": t("Nothing configured"), ...options}},
        () => device.defaultStartupType || "", async value => {
            device.defaultStartupType = isLoadingMethod(value) ? value : null;
            await manager.plugin.saveSettings();
        });
    fields.field("Show plugin descriptions", undefined, {type: "toggle"}, () => device.showDescriptions, async value => {
        device.showDescriptions = value;
        await manager.plugin.saveSettings();
        refresh();
    });
    manager.updateManifests();
    const plugins = manager.manifests;
    fields.custom("Set the delay for all plugins at once", undefined, row =>
        row.addDropdown(c => c.addOptions({"": t("Set all plugins to be:"), ...options}).onChange(observe(async value => {
            if (!isLoadingMethod(value)) return;
            for (const {id} of plugins) device.plugins[id] = {startupType: value};
            await manager.plugin.saveSettings();
            for (const {id} of plugins) await manager.setPluginStartup(id);
            refresh();
        }))));
    let filter = "";
    fields.field("Filter by: ", undefined, {type: "dropdown", options: {"": t("All"), ...options}}, () => filter,
        value => { filter = value; refresh(false); }, ["filter", t("Type to filter list")]);
    fields.parent.push({
        type: "group", heading: t("Plugins"),
        search: {placeholder: t("Type to filter list"), match: (item, query) =>
            item.name.toLowerCase().includes(query.toLowerCase())},
        items: plugins.map(plugin => ({
            name: plugin.name, desc: device.showDescriptions ? plugin.description : undefined,
            visible: () => !filter || manager.getPluginStartup(plugin.id) === filter,
            render(row) {
                row.addDropdown(c => c.addOptions(options).setValue(manager.getPluginStartup(plugin.id))
                    .onChange(observe(async value => {
                        if (!isLoadingMethod(value)) return;
                        await manager.updatePluginSettings(plugin.id, value);
                        await manager.setPluginStartup(plugin.id);
                        refresh(false);
                    })));
            }
        }))
    });
}
