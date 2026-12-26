import { changeBinding } from "./bindings";
import { observe } from "../utils/settings/lifecycle";
import { App, Modal, Setting, Notice } from "obsidian";
import { SidebarManager } from "./manager";
import { t } from "../i18n/helpers";
import { SettingGroup } from "obsidian";

export class GroupModal extends Modal {
    manager: SidebarManager;
    onSubmit: () => void;

    private busy = false;
    masterId: string = "";
    slaveId: string = "";
    groupName: string = "";
    groupSvg: string = "";

    constructor(app: App, manager: SidebarManager, onSubmit: () => void) {
        super(app);
        this.manager = manager;
        this.onSubmit = onSubmit;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.empty();
        contentEl.addClass("workspace-assistant-settings-modal");

        this.setTitle(t("Add New Group"));

        const fields = new SettingGroup(contentEl).listEl;
        new Setting(fields)
            .setName(t("Master View ID"))
            .setDesc(t("The view ID of the main tab (will be replaced by the group tab)"))
            .addText(text => text
                .onChange(value => this.masterId = value));

        new Setting(fields)
            .setName(t("Slave View ID"))
            .setDesc(t("The view ID of the split tab (hidden until group is active)"))
            .addText(text => text
                .onChange(value => this.slaveId = value));

        new Setting(fields)
            .setName(t("Group Name"))
            .setDesc(t("Name to display on the tab"))
            .addText(text => text
                .onChange(value => this.groupName = value));

        new Setting(fields)
            .setName(t("Group Icon"))
            .setDesc(t("SVG Code or Lucide Icon Name"))
            .addTextArea(text => text
                .setPlaceholder('<svg...> or "star"')
                .onChange(value => this.groupSvg = value));

        new Setting(fields)
            .addButton(btn => btn
                .setButtonText(t("Add Group"))
                .setCta()
                .onClick(observe(async () => {
                    if (this.busy || this.manager.plugin.settingsWriter.isClosed()) return;
                    this.busy = true;
                    btn.setDisabled(true);
                    try {
                        if (await this.createGroup() && !this.manager.plugin.settingsWriter.isClosed()) {
                            this.close();
                            this.onSubmit();
                        }
                    } finally {
                        this.busy = false;
                        btn.setDisabled(false);
                    }
                })));
    }

    onClose() {
        const { contentEl } = this;
        contentEl.empty();
    }

    async createGroup(): Promise<boolean> {
        const settings = this.manager.plugin.settings.mySideBar.tabs;

        if (!this.masterId || !this.slaveId || this.masterId === this.slaveId) {
            new Notice(t('Error: Invalid ID'));
            return false;
        }

        const masterParams = settings.elements[this.masterId];
        const slaveParams = settings.elements[this.slaveId];

        if (!masterParams || !slaveParams) {
            new Notice(t('Error: Invalid ID'));
            return false;
        }

        if (masterParams.side !== slaveParams.side) {
            new Notice(t('Error: Same Side'));
            return false;
        }

        if (!settings.bindings) settings.bindings = [];

        // Prevent duplicate bindings for same master
        if (settings.bindings.some(b => b.masterId === this.masterId)) {
            new Notice(t('Error: Master ID already bound'));
            return false;
        }

        const newBinding = {
            masterId: this.masterId,
            slaveId: this.slaveId,
            groupName: this.groupName,
            groupSvg: this.groupSvg
        };

        await changeBinding(this.manager.plugin, settings, () => {
            settings.bindings.push(newBinding);
            slaveParams.visible = false;
            masterParams.visible = true;
            slaveParams.order = masterParams.order + 0.01;
            const all = Object.values(settings.elements).sort((a, b) => a.order - b.order);
            all.forEach((el, idx) => el.order = idx);
        });
        if (this.manager.plugin.settingsWriter.isClosed()) return false;

        // Apply Masquerade Immediately
        const leaves = this.manager.contextualFeature.findLeavesByType(newBinding.masterId);
        leaves.forEach(l => this.manager.contextualFeature.applyVisualOverride(l, newBinding));

        // Apply Layout
        await this.manager.tabsFeature.applyLayout();

        return true;
    }
}
