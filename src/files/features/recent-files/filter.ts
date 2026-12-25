import type { App, TFile } from "obsidian";
import type { RecentFilesSettings } from "../../types";

type Bookmark = { path?: string; items?: Bookmark[] };

function isBookmarked(app: App, path: string): boolean {
    // Core bookmarks are not exposed by the public API.
    const internal = (app as App & {
        internalPlugins?: { getEnabledPluginById?(id: string): Bookmark | null };
    }).internalPlugins;
    const contains = (items?: Bookmark[]): boolean =>
        Array.isArray(items) && items.some(item => item?.path === path || contains(item?.items));
    try {
        return contains(internal?.getEnabledPluginById?.("bookmarks")?.items);
    } catch {
        // The internal API can change or throw while the core plugin is reloading.
        return false;
    }
}

export function createFilter(app: App, settings: RecentFilesSettings): (file: TFile) => boolean {
    const compile = (patterns: string[]) => patterns.filter(Boolean).map(pattern => new RegExp(pattern));
    const paths = compile(settings.omittedPaths);
    const tags = compile(settings.omittedTags);
    return file => {
        if (paths.some(re => re.test(file.path))) return false;
        if (tags.length) {
            const raw = app.metadataCache.getFileCache(file)?.frontmatter?.tags;
            const values = Array.isArray(raw) ? raw : [raw];
            if (values.some(value => typeof value === "string" && tags.some(re => re.test(value)))) return false;
        }
        return !settings.omitBookmarks || !isBookmarked(app, file.path);
    };
}
