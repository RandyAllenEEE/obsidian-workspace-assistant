import { observe } from "../utils/settings/lifecycle";
import { fieldsFor, settingsOf } from "../utils/settings/fields";
import type { Fields } from "../searchable-settings";
import { SnippetsManager } from "./manager";
import { t } from "../i18n/helpers";

export function renderSnippetsSettings(containerEl: Fields, manager: SnippetsManager, refresh: () => void) {
    const settings = manager.settings;
    fieldsFor(containerEl, settingsOf(manager.plugin)).field({
        name: "Show Status Bar Icon",
        desc: "Toggle the visibility of the snippets icon in the status bar.",
        control: { type: "toggle" },
        path: "mySnippets.showStatusBarIcon",
        onChanged: () => manager.updateStatusBar()
    });

    const css = manager.app.customCss;
    containerEl.custom("Scan Snippets", "Scan and refresh CSS snippet list", row =>
        row.addButton(b => b.setButtonText(t("Scan")).onClick(observe(async () => {
            await css.requestLoadSnippets();
            refresh();
        }))), [t("Manage Snippets"), "CSS"]);
    fieldsFor(containerEl, settingsOf(manager.plugin)).field({
        name: "Glass menu effect",
        desc: "Choose to change the background from the secondary background color of your theme to a glass background.",
        control: { type: "toggle" },
        path: "mySnippets.aestheticStyle"
    });

    fieldsFor(containerEl, settingsOf(manager.plugin)).field({
        name: "Auto open new snippet",
        desc: "Choose whether or not to open CSS snippet files immeditaley after creating them. It will open in your default app.",
        control: { type: "toggle" },
        path: "mySnippets.openSnippetFile"
    });
    fieldsFor(containerEl, settingsOf(manager.plugin)).field({
        name: "Set new snippet status",
        desc: "Choose whether or not to have newly created CSS snippet files toggled on automatically upon creation.",
        control: { type: "toggle" },
        path: "mySnippets.snippetEnabledStatus"
    });

    containerEl.field("CSS snippet template", "Set default CSS styling as a template for new CSS files you choose to create.",
        { type: "textarea", rows: 10 }, () => settings.stylingTemplate, async value => {
            settings.stylingTemplate = value;
            await manager.saveSettings();
        });
    containerEl.parent.push({
        type: "group", heading: t("Manage Snippets"),
        search: { placeholder: t("Type to filter list"), match: (item, query) =>
            item.name.toLowerCase().includes(query.toLowerCase()) },
        items: css.snippets.length ? css.snippets.map(name => ({
            name, render(row) {
                row.addToggle(toggle => toggle.setValue(css.enabledSnippets.has(name))
                    .onChange(value => css.setCssEnabledStatus(name, value)));
            }
        })) : [{ name: t("No CSS snippets found.") }]
    });
}
