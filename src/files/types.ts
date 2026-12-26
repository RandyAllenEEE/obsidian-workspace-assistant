export const RECENT_VIEW = "recent-files";

export interface HideFoldersSettings {
    enabled: boolean;
    areFoldersHidden: boolean;
    matchCaseInsensitive: boolean;
    addHiddenFoldersToObsidianIgnoreList: boolean;
    hideBottomStatusBarIndicatorText: boolean;
    enableCompatQuickExplorer: boolean;
    attachmentFolderNames: string[];
    ownedIgnoreFilters?: string[];
}

export interface RecentFilesSettings {
    enabled: boolean;
    trackOpened: boolean;
    trackEdited: boolean;
    maxLength: number;
    omittedPaths: string[];
    omittedTags: string[];
    omitBookmarks: boolean;
}

export interface MyFilesSettings {
    enabled: boolean;
    hideFolders: HideFoldersSettings;
    recentFiles: RecentFilesSettings;
}

export function recentEnabled(files: MyFilesSettings): boolean {
    const recent = files.recentFiles;
    return files.enabled && recent.enabled && (recent.trackOpened || recent.trackEdited);
}

export function createDefaultFilesSettings(): MyFilesSettings {
    return {
        enabled: true,
        hideFolders: {
            enabled: true,
            areFoldersHidden: true,
            matchCaseInsensitive: true,
            addHiddenFoldersToObsidianIgnoreList: false,
            hideBottomStatusBarIndicatorText: false,
            enableCompatQuickExplorer: false,
            ownedIgnoreFilters: [],
            attachmentFolderNames: ["attachments"]
        },
        recentFiles: {
            enabled: true,
            trackOpened: true,
            trackEdited: true,
            maxLength: 50,
            omittedPaths: [],
            omittedTags: [],
            omitBookmarks: false
        }
    };
}

export function normalizeFilesSettings(input?: Partial<MyFilesSettings>): MyFilesSettings {
    const files = createDefaultFilesSettings();
    if (typeof input?.enabled === "boolean") files.enabled = input.enabled;
    for (const key of ["hideFolders", "recentFiles"] as const) {
        const target = files[key];
        const saved: Record<string, unknown> = { ...input?.[key] };
        for (const [name, fallback] of Object.entries(target)) {
            const value = saved[name];
            if (Array.isArray(fallback) && Array.isArray(value)) {
                Object.assign(target, { [name]: value.filter(v => typeof v === "string") });
            } else if (typeof fallback === "boolean" && typeof value === "boolean") {
                Object.assign(target, { [name]: value });
            }
        }
    }
    const limit = input?.recentFiles?.maxLength;
    if (typeof limit === "number" && Number.isSafeInteger(limit) && limit > 0) files.recentFiles.maxLength = limit;
    return files;
}
