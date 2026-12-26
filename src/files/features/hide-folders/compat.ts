import { HideFoldersSettings } from '../../types';

export interface DocumentSelectorCompatLayer {
    getAdditionalDocumentSelectorStringForFolder?(folderName: string, pluginSettings: HideFoldersSettings): string;
    shouldMutationRecordTriggerFolderReProcessing?(record: MutationRecord): boolean;
}

export function getFolderNameWithoutPrefix(folderName: string) {
    if (folderName.toLowerCase().startsWith("endswith::")) {
        return folderName.substring("endsWith::".length).trim();
    } else if (folderName.toLowerCase().startsWith("startswith::")) {
        return folderName.substring("startsWith::".length).trim();
    } else {
        return folderName;
    }
}

/**
 * Compatibility for https://github.com/pjeby/quick-explorer/
 */
export const CompatQuickExplorer: DocumentSelectorCompatLayer = {
    getAdditionalDocumentSelectorStringForFolder: function (folderName: string, pluginSettings: HideFoldersSettings): string {
        if (folderName.toLowerCase().startsWith("endswith::")) {
            return `.is-qe-folder[data-file-path$="${CSS.escape(getFolderNameWithoutPrefix(folderName))}"${pluginSettings.matchCaseInsensitive ? " i" : ""}]`;
        } else if (folderName.toLowerCase().startsWith("startswith::")) {
            return `.is-qe-folder[data-file-path^="${CSS.escape(getFolderNameWithoutPrefix(folderName))}"${pluginSettings.matchCaseInsensitive ? " i" : ""}], .is-qe-folder[data-file-path*="/${CSS.escape(getFolderNameWithoutPrefix(folderName))}"${pluginSettings.matchCaseInsensitive ? " i" : ""}]`;
        } else {
            return `.is-qe-folder[data-file-path$="/${CSS.escape(folderName.trim())}"${pluginSettings.matchCaseInsensitive ? " i" : ""}], .is-qe-folder[data-file-path="${CSS.escape(folderName.trim())}"${pluginSettings.matchCaseInsensitive ? " i" : ""}]`;
        }
    },

    shouldMutationRecordTriggerFolderReProcessing: (record) => {
        for (const addedNode of record.addedNodes) {
            if (!(addedNode instanceof Element)) continue;
            if (addedNode.classList.contains("qe-popup-menu")) {
                // only changing the position of the most top-level menu is enough
                const firstQePopUpMenu = document.getElementsByClassName("qe-popup-menu")[0] as HTMLElement;

                if (!firstQePopUpMenu) return true;
                firstQePopUpMenu.style.top = "";
                firstQePopUpMenu.style.bottom = "1.7rem";

                return true;
            }
        }

        if (record.target?.parentElement?.classList.contains("is-qe-folder")) {
            return true;
        }

        return false;
    },
};
