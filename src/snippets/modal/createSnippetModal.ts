import { ButtonComponent, Modal, normalizePath, Notice, Setting, TextAreaComponent, TextComponent } from "obsidian";
import type { SnippetsManager } from "../manager";
import type { EnhancedApp } from "../types";
import { t } from "../../i18n/helpers";

function snippetName(title: string): string | null {
    const name = title.trim().replace(/(?:\.css)+$/i, "").trim();
    if (!name || /[<>:"/\\|?*\x00-\x1f]|\.$/.test(name) ||
        /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) return null;
    return name;
}

export default class CreateSnippetModal extends Modal {
    constructor(public app: EnhancedApp, private readonly manager: SnippetsManager) {
        super(app);
    }

    onOpen() {
        const { contentEl, app } = this;
        const css = app.customCss;
        const settings = this.manager.settings;
        this.setTitle(t("Create a CSS Snippet"));
        const title = new Setting(contentEl).setName(t("CSS Snippet Title"))
            .setDesc(t("Enter a file name with or without .css."));
        const input = new TextComponent(title.controlEl);
        const editor = new Setting(contentEl).setName(t("CSS Snippet Styles"))
            .setDesc(t("Add in styling for this CSS snippet file."));
        editor.settingEl.addClass("wa-snippet-form");
        const text = new TextAreaComponent(editor.controlEl).setValue(settings.stylingTemplate);
        text.inputEl.addClass("ms-css-editor");

        const save = new ButtonComponent(contentEl).setButtonText(t("Create Snippet")).setCta();
        let busy = false;
        save.onClick(async () => {
            if (busy) return;
            const name = snippetName(input.getValue());
            if (!name) {
                new Notice(t("Enter a valid CSS file name without a folder path."));
                input.inputEl.focus();
                return;
            }

            busy = true;
            save.setDisabled(true);
            input.inputEl.disabled = text.inputEl.disabled = true;
            let created = false;
            try {
                const folder = normalizePath(css.getSnippetsFolder());
                const path = normalizePath(folder + "/" + name + ".css");
                if (css.snippets.includes(name) || await app.vault.adapter.exists(path)) {
                    new Notice(t('"{fileName}.css" already exists.').replace("{fileName}", name));
                    return;
                }
                if (!await app.vault.adapter.exists(folder)) await app.vault.adapter.mkdir(folder);
                await app.vault.create(path, text.getValue());
                created = true;
                this.close();
                await css.requestLoadSnippets();
                if (settings.snippetEnabledStatus) await css.setCssEnabledStatus(name, true);
                if (settings.openSnippetFile) await app.openWithDefaultApp(path);
            } catch (error) {
                console.error("[Workspace Assistant] CSS snippet", error);
                new Notice(t(created ? "File created. Check snippet settings and reload snippets."
                    : "Could not create the snippet. Check the file name and folder permissions."));
            } finally {
                if (!created) {
                    busy = false;
                    save.setDisabled(false);
                    input.inputEl.disabled = text.inputEl.disabled = false;
                }
            }
        });
        input.inputEl.focus();
    }

    onClose() {
        this.contentEl.empty();
    }
}
