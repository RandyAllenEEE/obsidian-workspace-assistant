import type { App } from "obsidian";

export type EnhancedApp = App & {
    customCss: {
        snippets: string[];
        getSnippetsFolder: Function;
        getSnippetPath: Function;
        enabledSnippets: Function & { has: Function };
        setCssEnabledStatus: Function;
        requestLoadSnippets: Function;
    };
    openWithDefaultApp: Function;
};
