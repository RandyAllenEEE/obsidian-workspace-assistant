# Workspace Assistant

[简体中文](README.zh-CN.md) · [Release notes](release-notes.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

Workspace Assistant brings folder visibility, recent files, plugin startup, the status bar, CSS snippets and sidebar layouts into five independently switchable modules. It requires **Obsidian 1.13.4 or later** for native searchable settings.

## Finding the settings

Enable the plugin and open **Settings → Community plugins → Workspace Assistant**. In Chinese, search for **工作区助手**. The settings sidebar, page title, search results and installed plugin details follow the Obsidian interface language. Other languages fall back to English.

The plugin applies its translated labels in memory when registering its settings. A disabled plugin can appear under its original name, **Workspace Assistant**. The installation directory, plugin ID and command IDs stay the same. After a language change, reload Obsidian to refresh the labels.

## Using the modules

### My Files

- **Hide folders** accepts exact names, `startsWith::` and `endsWith::` patterns. Use the ribbon icon or **Toggle visibility of hidden folders** to show them again. Quick Explorer compatibility and adding rules to Obsidian's exclusions are separate options. Existing user exclusions are preserved.
- **Recent files** keeps separate lists for opened files and edited Markdown notes. Use **Open recent files** or pair the view with File Explorer in My SideBar. A switch appears when both histories are enabled. Turning both off retains the sidebar binding.
- Hover over a filename for its vault-relative path. Each list holds 50 entries by default. Exclude paths and frontmatter tags with one regular expression per line, or exclude bookmarks. Both lists use these filters independently of folder visibility.
- Preview, open, drag or remove individual entries. Right-click to clear one list or use settings to clear both. Clearing history leaves notes intact. The plugin stores paths and the selected list in `recent-files.json`. Sync tools may copy it. Concurrent device histories are not merged.

File Explorer has no public row-filtering API. The plugin checks each view before filtering rows during layout. If required methods are missing, row formats change or a refresh fails, only the affected view switches to hiding rendered rows. Scrolling and keyboard navigation can encounter gaps in that mode. Turn off folder hiding to restore the original view.

### My Plugins

Choose Disabled, Instant, Short delay or Long delay for individual plugins or a batch. Adjust the delay between plugins to stagger startup. Separate mobile rules are optional. Switching profiles reschedules pending starts and leaves running plugins alone. If a plugin stays disabled after a restart, check its saved startup rule.

### My Status Bar

Use the native settings list to reorder or hide items. Late-loading plugins can insert items without taking the IDs assigned to existing items.

### My Snippets

Open the CSS menu in the status bar to toggle, open or reload snippets. To create one, choose **Create new CSS snippet** in the command palette. Both `Theme` and `Theme.css` create `Theme.css` in the configured snippets folder. The first save creates the folder if needed. A duplicate name or failed write leaves the draft available for correction.

### My SideBar

- **Auto Hide** opens either desktop sidebar on hover. Mobile drawers retain their native behavior.
- **Overlay mode** is off by default. When enabled, a temporary sidebar floats over the editor. A manually opened sidebar stays docked beside it.
- **Sync left and right** links the hover behavior. Moving between sides, using a menu or typing in a sidebar search field keeps temporary sidebars open. After the pointer leaves and focus moves away, only temporary sidebars close.
- **Contextual groups** open a paired view below its main view and keep their tabs together. Native lists control the order and visibility of sidebar tabs and ribbon icons.

## Installation

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/RandyAllenEEE/obsidian-workspace-assistant/releases/latest) or build the current branch below.
2. Copy these three files to `.obsidian/plugins/obsidian-workspace-assistant/` in your vault. Keep `data.json` and `recent-files.json` when upgrading.
3. Restart Obsidian and enable Workspace Assistant.

**Upgrading from before 3.1.0**. Back up your settings and disable the standalone Recent Files plugin, including in My Plugins. Both use the `recent-files` view ID. Folder settings now live in `myFiles.hideFolders`. Existing `myFolders` values and standalone history require manual migration.

### Migrate an existing Obsidian Assistant installation

If your vault already uses `obsidian-assistant`, download the three new release
attachments into one directory. From a clone of this repository, preview the
migration with Node.js 24.

```sh
node scripts/migrate-installation.mjs "/path/to/vault/.obsidian" "/path/to/release"
```

Close Obsidian on devices using the vault and pause any sync that copies its
configuration. Run the same command with `--apply`, then reopen Obsidian.
The script moves the old installation into a backup next to the vault, preserves
its settings, and updates the enabled-plugin list, shortcuts, and workspace
references. Keep the backup until you have verified your settings. If needed,
close Obsidian, move the new installation out of the plugins directory, then
restore the old plugin folder and the backed-up JSON files to their original
locations.

If a button or automation uses an exact command display name such as
`Obsidian Assistant: …`, update the prefix to `Workspace Assistant: …`.

## Development checks

Use Node.js 24 in a clone of the repository.

```sh
npm ci
npm test
npx tsc --noEmit
node .github/scripts/release.mjs verify
npm run build
```

The installable files are in `build/`. See [Testing](TESTING.md) for randomized regression checks and a desktop smoke test in an isolated vault.

### Publishing

Push the verified branch to `main` and check the [release workflow](.github/workflows/release.yml). A separate push of a matching `X.Y.Z` tag triggers publication of a GitHub Release.

## Acknowledgments

Workspace Assistant builds on these projects.

1. **[chetachi](https://github.com/chetachiezikeuzor)** - Creator of [MySnippets Plugin](https://github.com/chetachiezikeuzor/mysnippets-plugin)
   - Original CSS snippet manager with status bar integration

2. **[JonasDoesThings](https://github.com/JonasDoesThings)** - Creator of [Hide Folders](https://github.com/JonasDoesThings/obsidian-hide-folders)
   - Original folder visibility management system

3. **[Alan Grainger](https://github.com/alangrainger)** - Creator of [Lazy Plugin Loader](https://github.com/alangrainger/obsidian-lazy-plugins)
   - Original delayed plugin loading mechanism

4. **[Kacper Darowski (opisek)](https://opisek.net/)** - Creator of [Status Bar Organizer](https://github.com/Opisek/obsidian-statusbar-organizer)
   - Original status bar customization system

5. **[Bradley Wyatt](https://github.com/bwya77)** - Creator of [Obsidian Quick Peek Sidebar](https://github.com/bwya77/obsidian-quick-peek-sidebar)
   - Original sidebar auto-hide and hover interaction logic

6. **[Tony Grosinger](https://github.com/tgrosinger)** - Creator of [Recent Files](https://github.com/tgrosinger/recent-files-obsidian)
   - Original recent files view and interactions

---

## License

The combined release is distributed under [GPL-3.0-only](LICENSE). Randy Allen's
original contributions are also available under the [MIT License](licenses/Workspace-Assistant-MIT.txt).
The [third-party notices](THIRD_PARTY_NOTICES.md) identify the upstream terms and
the corresponding source available with each Release.
