import { Menu, Notice } from "obsidian";
import type { SnippetsManager } from "../manager";
import type { MySnippetsSettings } from "../../settings";
import type { EnhancedApp } from "../types";
import { t } from "../../i18n/helpers";
import { observe } from "../../utils/settings/lifecycle";

export default function snippetsMenu(app: EnhancedApp, manager: SnippetsManager, settings: MySnippetsSettings) {
    const css = app.customCss;
    const at = { x: window.innerWidth - 15, y: window.innerHeight - 37 };
    const menu = new Menu().setUseNativeMenu(false);
    const label = (text: string) => {
        const title = document.createDocumentFragment();
        title.createSpan({ text, cls: settings.aestheticStyle ? "wa-snippet-glass" : "wa-snippet-label" });
        return title;
    };
    for (const name of css.snippets) {
        menu.addItem(item => item.setTitle(label(name)).setChecked(css.enabledSnippets.has(name))
            .onClick(() => css.setCssEnabledStatus(name, !css.enabledSnippets.has(name))));
    }
    menu.addSeparator();
    menu.addItem(item => item.setTitle(label(t("Open snippet"))).setIcon("file-code")
        .setDisabled(!css.snippets.length).onClick(() => {
            const files = new Menu();
            for (const name of css.snippets) files.addItem(file => file.setTitle(name)
                .onClick(() => app.openWithDefaultApp(css.getSnippetPath(name))));
            files.showAtPosition(at);
        }));
    menu.addItem(item => item.setTitle(t("Reload snippets")).setIcon("refresh-cw").onClick(observe(async () => {
        await css.requestLoadSnippets();
        new Notice(t("Snippets reloaded"));
    })));
    menu.addItem(item => item.setTitle(t("Open snippets folder")).setIcon("folder-open")
        .onClick(() => app.openWithDefaultApp(css.getSnippetsFolder())));
    menu.addItem(item => item.setTitle(t("Create new snippet")).setIcon("plus").onClick(() => manager.openCreateModal()));
    menu.showAtPosition(at);
}
