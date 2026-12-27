# Release notes

## 3.1.2

- Find **工作区助手** in the Chinese settings sidebar, search results and installed plugin list. The enabled plugin also shows its description in Chinese. English and other languages use **Workspace Assistant**.
- Keep existing plugin IDs, command IDs, settings, shortcuts and recent file history. The minimum Obsidian version remains 1.13.4.
- Test language fallback, disable and re-enable behavior, delayed plugin startup, sidebar focus, folder filtering and snippet creation failures.

If you are upgrading from 3.1.0, see the 3.1.1 changes below. Replace `main.js`, `manifest.json` and `styles.css` together and keep your data files.

## 3.1.1

- Reorder status bar items, sidebar views and ribbon icons with native lists. Sorting within one group preserves the order of other groups.
- Configure plugin startup delays, filters and recent file limits with native controls.
- Toggle a CSS snippet and open its file through separate menu actions.
- Filter hidden folders before File Explorer lays out its rows. An incompatible view falls back to hiding rendered rows.
- Capture recent edits even when saving or switching notes immediately. Recent file paths still appear on hover.
- Keep manually opened sidebars docked in Overlay Mode. Hovering, crossing sides and using a search field or menu respect the configured delays and pinned state.
- Reapply mobile startup rules to pending plugins when switching profiles.
- Preserve status bar IDs when a plugin inserts a new item before existing ones.
- Accept snippet names with or without `.css`, create the snippets folder on demand and retain drafts after duplicate names or failed writes.
- Requires Obsidian 1.13.4 or later.

## 3.1.0

- My Files combines Hide Folders and Recent Files with separate switches and filters.
- Track opened and edited files independently. A switch appears when both lists are enabled.
- Keep recent paths in `recent-files.json` and pair the view with File Explorer through My SideBar.
- Disable the standalone Recent Files plugin before upgrading. Back up your settings. The `myFolders` key has moved to `myFiles.hideFolders` without automatic migration.

## 3.0.0

- Find folder, plugin, sidebar, status bar and CSS snippet controls through native settings search.
- Keep module switches in sync during rapid changes, including nested sidebar features.
- Serialize saves and handle failures from drag-and-drop, grouping and status bar controls.
- Keep existing settings and minimum Obsidian version (0.15.0). Pending edits are flushed on close. Failed writes show a notice and can be retried without discarding changes in memory.

## 2.1.1

- Use compact settings rows and consistent disclosure controls across the existing workspace modules.
- Save status bar preferences when a new item is discovered or the user changes a setting.

The release's `license-notices.zip` contains the licenses and third-party notices. Use the matching source archive to rebuild the plugin.
