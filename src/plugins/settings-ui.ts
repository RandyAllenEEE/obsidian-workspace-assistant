import { observe } from "../utils/settings/lifecycle";
import { rows, type Target } from "../setting-rows";
import { DropdownComponent, Setting } from "obsidian";
import { PluginsManager } from "./manager";
import { isLoadingMethod, LoadingMethod } from "../settings";
import { t } from "../i18n/helpers";

export function renderPluginsSettings(containerEl: Target, manager: PluginsManager, refresh: () => void) {
    const view = new PluginsSettingsView(containerEl, manager, refresh);
    view.display();
}

type DelaySettingKey = "shortDelaySeconds" | "longDelaySeconds";

class PluginsSettingsView {
    manager: PluginsManager;
    containerEl: Target;
    filterMethod: LoadingMethod | undefined;
    filterString: string | undefined;
    dropdowns: DropdownComponent[] = [];
    pluginListContainer?: HTMLElement;

    constructor(containerEl: Target, manager: PluginsManager, private refresh: () => void) {
        this.containerEl = containerEl;
        this.manager = manager;
    }

    get settings() {
        return this.manager.settings;
    }

    async display() {
        const { containerEl } = this;

        if (!this.settings.enabled) return;

        rows(containerEl).custom("Separate desktop/mobile configuration", undefined, (row) => {
            row.setDesc(
                t(
                    "Enable this if you want to have different settings depending whether you're using a desktop or mobile device. All of the settings below can be configured differently on desktop and mobile. You're currently using the {device} settings."
                ).replace("{device}", this.manager.device)
            ).addToggle((toggle) => {
                toggle.setValue(this.settings.dualConfigs).onChange(observe(async (value) => {
                    this.settings.dualConfigs = value;
                    await this.manager.refreshDeviceConfiguration();
                    await this.manager.plugin.saveSettings();
                    if ("field" in this.containerEl) {
                        this.refresh();
                        return;
                    }
                    this.containerEl.empty();
                    await this.display();
                }));
            });
        });

        // Timers
        (
            Object.entries({
                shortDelaySeconds: "Short delay (seconds)",
                longDelaySeconds: "Long delay (seconds)"
            }) as [DelaySettingKey, string][]
        ).forEach(([key, name]) => {
            rows(containerEl).custom(name, undefined, (row) =>
                row.addText((text) =>
                    text.setValue(this.manager.deviceSettings[key].toString()).onChange(observe(async (value) => {
                        const parsed = Number(value);
                        if (!Number.isFinite(parsed) || parsed < 0) {
                            text.setValue(this.manager.deviceSettings[key].toString());
                            return;
                        }
                        this.manager.deviceSettings[key] = Number(parsed.toFixed(3));
                        await this.manager.plugin.saveSettings();
                    }))
                )
            );
        });

        rows(containerEl).custom("Default startup type for new plugins", undefined, (row) => {
            row.addDropdown((dropdown) => {
                dropdown.addOption("", t("Nothing configured"));
                this.addDelayOptions(dropdown);
                dropdown
                    .setValue(this.manager.deviceSettings.defaultStartupType || "")
                    .onChange(observe(async (value: string) => {
                        this.manager.deviceSettings.defaultStartupType = isLoadingMethod(value) ? value : null;
                        await this.manager.plugin.saveSettings();
                    }));
            });
        });

        rows(containerEl).field(
            "Show plugin descriptions",
            undefined,
            { type: "toggle" },
            () => this.manager.deviceSettings.showDescriptions,
            async (value) => {
                this.manager.deviceSettings.showDescriptions = value;
                await this.manager.plugin.saveSettings();
                this.buildPluginList();
            }
        );

        rows(containerEl).custom("Set the delay for all plugins at once", undefined, (row) => {
            row.addDropdown((dropdown) => {
                dropdown.addOption("", t("Set all plugins to be:"));
                this.addDelayOptions(dropdown);
                dropdown.onChange(observe(async (value: string) => {
                    if (!isLoadingMethod(value)) return;
                    const pluginIds = this.manager.manifests.map((plugin) => plugin.id);
                    pluginIds.forEach((pluginId) => {
                        this.manager.deviceSettings.plugins[pluginId] = { startupType: value };
                    });
                    this.dropdowns.forEach((d) => d.setValue(value));
                    dropdown.setValue("");
                    await this.manager.plugin.saveSettings();
                    for (const pluginId of pluginIds) {
                        await this.manager.setPluginStartup(pluginId);
                    }
                }));
            });
        });

        if ("field" in containerEl) {
            containerEl.onHide(() => {
                this.dropdowns = [];
                this.pluginListContainer = undefined;
            });
            containerEl.custom(
                "Plugins",
                undefined,
                (row) => this.showList(row.settingEl.createDiv({ cls: "workspace-native-list" })),
                [t("Type to filter list"), "filter"]
            );
        } else {
            const details = containerEl.createEl("details", { cls: "assistant-module-frame" });
            details.open = true;
            details.createEl("summary", { cls: "assistant-settings-section-header", text: t("Plugins") });
            this.showList(details.createDiv());
        }
    }
    private showList(pluginsContent: HTMLElement) {
        this.filterMethod = undefined;
        this.filterString = undefined;

        const filterContainer = pluginsContent.createDiv();
        const filterLabel = filterContainer.createSpan({ text: t("Filter by: ") });
        filterLabel.style.marginRight = "10px";

        this.addFilterButton(filterContainer, t("All"));
        Object.keys(LoadingMethod).forEach((key) =>
            this.addFilterButton(
                filterContainer,
                t(LoadingMethod[key as LoadingMethod] as any) || key,
                key as LoadingMethod
            )
        );

        new Setting(pluginsContent).addText((text) =>
            text.setPlaceholder(t("Type to filter list")).onChange((value) => {
                this.filterString = value;
                this.buildPluginList();
            })
        );

        this.pluginListContainer = pluginsContent.createEl("div");
        this.buildPluginList();
    }

    buildPluginList() {
        const list = this.pluginListContainer;
        if (!list) return;
        list.empty();
        this.dropdowns = [];
        this.manager.updateManifests(); // Ensure fresh list

        this.manager.manifests.forEach((plugin) => {
            const currentValue = this.manager.getPluginStartup(plugin.id);

            if (this.filterMethod && currentValue !== this.filterMethod) return;
            if (this.filterString && !plugin.name.toLowerCase().includes(this.filterString.toLowerCase())) return;

            new Setting(list)
                .setName(plugin.name)
                .addDropdown((dropdown) => {
                    this.dropdowns.push(dropdown);
                    this.addDelayOptions(dropdown);

                    dropdown.setValue(currentValue).onChange(observe(async (value: string) => {
                        if (!isLoadingMethod(value)) return;
                        await this.manager.updatePluginSettings(plugin.id, value);
                        await this.manager.setPluginStartup(plugin.id);
                    }));
                })
                .then((setting) => {
                    if (this.manager.deviceSettings.showDescriptions) {
                        setting.setDesc(plugin.description);
                    }
                });
        });
    }

    addDelayOptions(el: DropdownComponent) {
        const loadingMethodsDisplay: { [key in LoadingMethod]: string } = {
            disabled: t("⛔ Disable plugin"),
            instant: t("⚡ Instant"),
            short: t("⌚ Short delay"),
            long: t("💤 Long delay")
        };
        Object.keys(loadingMethodsDisplay).forEach((key) => {
            el.addOption(key, loadingMethodsDisplay[key as LoadingMethod]);
        });
    }

    addFilterButton(el: HTMLElement, text: string, value?: LoadingMethod) {
        const link = el.createEl("button", { text });
        link.addClass("lazy-plugin-filter");
        link.style.marginRight = "5px";
        link.onclick = () => {
            this.filterMethod = value;
            this.buildPluginList();
        };
    }
}
