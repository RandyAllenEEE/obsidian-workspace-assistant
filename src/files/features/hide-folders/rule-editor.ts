import { App, Modal, Notice, Setting, SettingGroup } from "obsidian";
import type { Fields } from "../../../searchable-settings";
import { t } from "../../../i18n/helpers";
import { observe } from "../../../utils/settings/lifecycle";
import { confirmAction } from "../../../utils/settings/confirm";
import { commitSettings } from "../../../utils/settings/save-queue";
import type { HideFoldersFeature } from "./manager";
import { modes, parseRules, splitRule, type Mode } from "./rules";

const help = "The names of the folders to hide, one per line. Either exact folder-names, startsWith::FOLDERPREFIX, or endsWith::FOLDERSUFFIX";
const invalid = "Correct empty, ambiguous or duplicate rules before saving.";
const labels = { exact: "Exact name", prefix: "Starts with", suffix: "Ends with" };

class RuleEditor extends Modal {
    private busy = false;
    constructor(app: App, private initial: string, private bulk: boolean,
        private submit: (text: string) => Promise<boolean>, private signal: AbortSignal) {
        super(app);
    }

    private stop = () => this.close();

    onOpen() {
        if (this.signal.aborted) return this.close();
        this.signal.addEventListener("abort", this.stop, { once: true });
        this.setTitle(t(this.bulk ? "Batch edit" : "Folders to hide"));
        const host = new SettingGroup(this.contentEl).listEl;
        const rows: Setting[] = [];
        const field = (label: string) => {
            const row = new Setting(host).setName(t(label));
            rows.push(row);
            return row;
        };
        let { mode, value } = splitRule(this.initial);
        if (this.bulk) {
            value = this.initial;
            field("Folders to hide").setDesc(t(help)).addTextArea(c => {
                c.setValue(value).setPlaceholder(t("attachments\nendsWith::_attachments")).onChange(v => value = v);
                c.inputEl.rows = 9;
            });
        } else {
            field("Match").addDropdown(c => c.addOptions({
                exact: t(labels.exact), prefix: t(labels.prefix), suffix: t(labels.suffix)
            }).setValue(mode).onChange(v => mode = v as Mode));
            field("Folder name").addText(c => c.setValue(value).onChange(v => value = v));
        }
        if (this.initial && !parseRules(this.initial, false)) field(invalid);
        const actions = new Setting(this.contentEl);
        rows.push(actions);
        actions.addButton(b => b.setButtonText(t("Cancel")).onClick(() => this.close()))
            .addButton(b => b.setButtonText(t("Save")).setCta().onClick(observe(async () => {
                if (this.busy || this.signal.aborted) return;
                if (!this.bulk && (!value.trim() || /::|[\r\n]/.test(value))) {
                    new Notice(t(invalid));
                    return;
                }
                this.busy = true;
                rows.forEach(row => row.setDisabled(true));
                try {
                    if (await this.submit(this.bulk ? value : modes[mode] + value.trim())) this.close();
                } finally {
                    this.busy = false;
                    rows.forEach(row => row.setDisabled(false));
                }
            })));
    }

    onClose() {
        this.signal.removeEventListener("abort", this.stop);
        this.contentEl.empty();
    }
}

export function folderRules(fields: Fields, manager: HideFoldersFeature, refresh: () => void) {
    const { plugin, settings } = manager;
    const original = settings.attachmentFolderNames;
    const entries = original.slice();
    const insensitive = settings.matchCaseInsensitive;
    const current = () => settings.matchCaseInsensitive === insensitive && !plugin.settingsWriter.isClosed() && manager.settings === settings &&
        settings.attachmentFolderNames === original && original.length === entries.length &&
        original.every((val, i) => val === entries[i]);
    let busy = false;

    async function apply(next: string[] | null) {
        if (busy || plugin.settingsWriter.isClosed()) return false;
        if (!next || !parseRules(next.join("\n"), settings.matchCaseInsensitive)) {
            new Notice(t(invalid));
            return false;
        }
        if (!current()) {
            new Notice(t("Settings changed. Reopen the editor."));
            return false;
        }
        if (JSON.stringify(next) === JSON.stringify(entries)) return true;
        busy = true;
        try {
            const remaining = next.slice();
            const removed = entries.filter(value => {
                const index = remaining.indexOf(value);
                if (index < 0) return true;
                remaining.splice(index, 1);
                return false;
            });
            // The native list restores its row focus at the end of a keyboard deletion.
            // Let it finish before ConfirmationModal assigns initial focus to Cancel.
            if (removed.length) await new Promise<void>(resolve => window.setTimeout(resolve, 0));
            if (!current()) {
                if (!plugin.settingsWriter.isClosed()) new Notice(t("Settings changed. Reopen the editor."));
                return false;
            }
            if (removed.length && !await confirmAction(plugin.app, t("Remove these rules?"),
                removed.join("\n"), t("Delete"), t("Cancel"), plugin.settingsWriter.signal)) return false;
            if (!current()) {
                if (!plugin.settingsWriter.isClosed()) new Notice(t("Settings changed. Reopen the editor."));
                return false;
            }
            settings.attachmentFolderNames = next;
            await commitSettings(undo => plugin.saveSettings(undo), () => {
                if (settings.attachmentFolderNames === next) settings.attachmentFolderNames = original;
            });
            if (!plugin.settingsWriter.isClosed() && settings.attachmentFolderNames === next) {
                manager.processFolders(true);
                refresh();
                await manager.updateObsidianIgnoreList();
            }
            return true;
        } finally {
            busy = false;
        }
    }
    const open = (index: number) => {
        if (!current() || busy) return;
        const bulk = index < 0;
        new RuleEditor(plugin.app, bulk ? entries.join("\n") : entries[index] ?? "", bulk, text => {
            if (bulk) return apply(parseRules(text, settings.matchCaseInsensitive));
            const next = entries.slice();
            next[index] = text;
            return apply(next);
        }, plugin.settingsWriter.signal).open();
    };

    fields.custom("Folders to hide", help, row => {
        row.addButton(b => b.setButtonText(t("Batch edit")).onClick(() => open(-1)));
        if (settings.addHiddenFoldersToObsidianIgnoreList || settings.ownedIgnoreFilters?.length) {
            row.addButton(b => b.setButtonText(t("Retry exclusion sync")).onClick(observe(async () => {
                b.setDisabled(true);
                try { await manager.updateObsidianIgnoreList(true); }
                finally { b.setDisabled(false); }
            })));
        }
    }, ["startsWith::", "endsWith::", t("Batch edit")]);
    fields.parent.push({
        type: "list", heading: t("Folders to hide"), emptyState: t("No folder rules"),
        addItem: { name: t("Add folder rule"), action: () => open(entries.length) },
        onDelete: observe(async index => {
            if (index >= 0 && index < entries.length) await apply(entries.filter((_, i) => i !== index));
        }),
        items: entries.map((raw, index) => {
            const { mode, value } = splitRule(raw);
            const valid = parseRules(raw, false)?.length === 1;
            return {
                name: valid ? value : raw || "∅", desc: t(valid ? labels[mode] : invalid),
                aliases: [raw, t("Folders to hide")], action: () => open(index)
            };
        })
    });
}
