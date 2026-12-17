import { observe } from "../utils/settings/lifecycle";
import { fieldsFor, settingsOf } from "../utils/settings/fields";
import { rows, type Target } from "../setting-rows";
import { Setting, TextAreaComponent } from "obsidian";
import { SnippetsManager } from "./manager";
import { setAttributes } from "./util/setAttributes";
import { t } from "../i18n/helpers";

export function renderSnippetsSettings(containerEl: Target, manager: SnippetsManager) {
    const settings = manager.settings;
    fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
        name: "Show Status Bar Icon",
        desc: "Toggle the visibility of the snippets icon in the status bar.",
        control: { type: "toggle" },
        path: "mySnippets.showStatusBarIcon",
        onChanged: () => manager.updateStatusBar()
    });

    if ("field" in containerEl) {
        containerEl.custom(
            "Manage Snippets",
            undefined,
            (row) => renderSnippetsList(row.settingEl.createDiv({ cls: "workspace-native-list" }), manager),
            [t("Scan Snippets"), "scan snippets", "CSS"]
        );
    } else {
        const snippetsSection = containerEl.createEl("details", {
            cls: "assistant-module-frame assistant-settings-subsection"
        });
        snippetsSection.createEl("summary", {
            cls: "assistant-settings-section-header",
            text: t("Manage Snippets")
        });
        renderSnippetsList(snippetsSection.createDiv(), manager);
    }

    fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
        name: "Glass menu effect",
        desc: "Choose to change the background from the secondary background color of your theme to a glass background.",
        control: { type: "toggle" },
        path: "mySnippets.aestheticStyle"
    });

    fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
        name: "Auto open new snippet",
        desc: "Choose whether or not to open CSS snippet files immeditaley after creating them. It will open in your default app.",
        control: { type: "toggle" },
        path: "mySnippets.openSnippetFile"
    });
    fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
        name: "Set new snippet status",
        desc: "Choose whether or not to have newly created CSS snippet files toggled on automatically upon creation.",
        control: { type: "toggle" },
        path: "mySnippets.snippetEnabledStatus"
    });

    rows(containerEl).custom(
        "CSS snippet template",
        "Set default CSS styling as a template for new CSS files you choose to create.",
        (stylingTemplateSetting) => {
            stylingTemplateSetting.settingEl.setAttribute("style", "display: grid; grid-template-columns: 1fr;");
            stylingTemplateSetting
                .setName(t("CSS snippet template"))
                .setDesc(t("Set default CSS styling as a template for new CSS files you choose to create."));

            const stylingTemplateContent = new TextAreaComponent(stylingTemplateSetting.controlEl);
            setAttributes(stylingTemplateContent.inputEl, {
                style: "margin-top: 12px; width: 100%;  height: 32vh;",
                class: "ms-css-editor"
            });
            stylingTemplateContent.setValue(settings.stylingTemplate).onChange(observe(async (value) => {
                settings.stylingTemplate = value;
                await manager.saveSettings();
            }));
        }
    );
}

function renderSnippetsList(containerEl: HTMLElement, manager: SnippetsManager) {
    containerEl.empty();
    const app = manager.app;
    const customCss = app.customCss;
    const currentSnippets = customCss.snippets;

    new Setting(containerEl)
        .setName(t("Scan Snippets"))
        .setDesc(t("Scan and refresh CSS snippet list"))
        .addButton((button) =>
            button.setButtonText(t("Scan")).onClick(async () => {
                await customCss.requestLoadSnippets();
                renderSnippetsList(containerEl, manager);
            })
        );

    if (currentSnippets.length === 0) {
        containerEl.createEl("p", { text: t("No CSS snippets found.") });
        return;
    }

    currentSnippets.forEach((snippet: string) => {
        new Setting(containerEl).setName(snippet).addToggle((toggle) => {
            toggle.setValue(customCss.enabledSnippets.has(snippet)).onChange((value) => {
                customCss.setCssEnabledStatus(snippet, value);
            });
        });
    });
}
