# Workspace Assistant

Requires Obsidian 1.13.4 or later for native, searchable settings.

An all-in-one assistant plugin that integrates multiple powerful Obsidian plugins into a unified, modular system. Workspace Assistant combines the functionality of popular plugins while adding improvements in architecture, internationalization, and user experience.

## What's New in v3.1.1

Reorder status bar items, sidebar views and ribbon icons in native lists. Use the CSS snippets menu to toggle a snippet or open its file. If a plugin stays disabled after a restart, check its saved startup rule in My Plugins.

On desktop, Overlay Mode keeps the editor width steady during hover. Open a sidebar manually to dock it beside the editor. File Explorer now skips hidden folders during layout on supported versions of Obsidian.

## What's New in v3.1.0

My Files brings folder visibility and two independent recent file lists together. Switch between opened and edited files inside a single sidebar view. Each history can be switched off separately.

## 🌟 Features

Workspace Assistant provides **five independent modules**, each can be enabled or disabled separately:

### 📝 MySnippets - CSS Snippet Manager
Manage your CSS snippets with ease through a convenient status bar menu.
- Toggle snippets on/off with a single click
- Quick access to snippet files
- Create snippets from a template and keep your draft if the name is taken or the write fails
- Reload snippets without restarting Obsidian
- Glass menu effect option

### 📁 MyFiles - Folder visibility and recent files
Hide and show folders in your file explorer to reduce visual clutter.
- Hide specific folders by name
- Support for exact match, `startsWith::`, and `endsWith::` patterns
- Case-insensitive matching option
- Add hidden folders to Obsidian's exclusion list
- Compatible with quick-explorer plugin
- Track recently opened files and recently edited Markdown notes independently
- Hover over a filename to see its vault-relative path in either list
- Exclude paths, frontmatter tags or bookmarked files from both lists
- Open, preview, drag and remove files from the list without modifying the notes

### ⚡ MyPlugins - Lazy Plugin Loader  
Optimize Obsidian's startup time by delaying plugin loading.
- Four loading modes: Disabled, Instant, Short delay, Long delay
- Configure individual plugins with different startup times
- Separate desktop/mobile configurations
- Batch operations for quick setup
- Staggered loading to prevent performance spikes

### 🎛️ MyStatusBar - Status Bar Organizer
Customize your status bar by reordering and hiding elements.
- Drag-and-drop reordering
- Toggle element visibility

### 📏 MySideBar - Advanced Sidebar Manager
Complete control over your Obsidian sidebars, tabs, and ribbons.
- **Auto Hide** opens desktop sidebars on hover. The mobile drawers retain their native behavior.
  - **Smart Pinning** keeps a manually opened sidebar docked, even when both sides are linked.
  - **Overlay Mode** lets temporary sidebars float over the editor. This option is off by default.
- **Contextual Groups**: Combine two sidebar tabs (Master & Slave) into a single functional unit.
  - **Split View**: Automatically open the Slave view below the Master view.
  - **Auto-Sort**: Slave tab automatically follows the Master tab.
- **Sidebar Tab Manager**: Drag-and-drop to reorder all sidebar tabs.
- **Ribbon Manager**: Reorder and hide ribbon icons.

---

## 📦 Installation

### From a GitHub Release

**Upgrading to 3.1.0**. Back up your settings and disable the standalone Recent Files plugin, including in My Plugins. Both use the same `recent-files` view ID. The folder settings now live in `myFiles.hideFolders`. Existing `myFolders` values and standalone history are not imported automatically.

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/RandyAllenEEE/obsidian-workspace-assistant/releases/latest).
2. Copy the files to `.obsidian/plugins/obsidian-workspace-assistant/` in your vault.
3. Restart Obsidian and enable Workspace Assistant. For upgrades, replace the three release files and keep `data.json`.

### Migrate an existing Obsidian Assistant installation

If your vault already uses `obsidian-assistant`, download the three new release
attachments into one directory. From a clone of this repository, preview the
migration with Node.js 24:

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

### Manual Build

```bash
# Clone the repository
git clone https://github.com/RandyAllenEEE/obsidian-workspace-assistant.git
cd obsidian-workspace-assistant

# Install dependencies with Node.js 24
npm ci

# Check and build the plugin
npm test
npx tsc --noEmit
node .github/scripts/release.mjs verify
npm run build
```

Copy `main.js`, `manifest.json` and `styles.css` from `build/` to the plugin directory in a test vault. Keep `data.json` and `recent-files.json` when upgrading.

### Publishing

Run the checks in [the release workflow](.github/workflows/release.yml) and push the updated default branch. Once its checks pass, push only the `X.Y.Z` tag that matches `manifest.json`. The tag run rebuilds, packages, and verifies the attachments before publishing the GitHub Release.

---

## 🚀 Usage

### Module Management
Each module can be independently enabled or disabled in the plugin settings:
1. Open Settings → Workspace Assistant
2. Navigate to the module you want to configure
3. Toggle the "Enable" switch

### Module-Specific Guides

#### MySnippets
- Click the CSS snippet icon in the status bar
- Use the command palette to open the snippets menu or create a snippet.
- Enter a filename such as `Theme` or `Theme.css`. Both create `Theme.css` in the configured snippets folder. The first save creates the folder if needed.

#### MyFiles
- Configure folders to hide in settings
- Click the ribbon icon or use the **Toggle visibility of hidden folders** command.
- File Explorer has no public row filter. The plugin checks each view for compatible internal methods before filtering its folder list. If the methods are missing, the rows change shape or a refresh fails, only that view switches to hiding rendered rows. In this fallback mode, scrolling and keyboard navigation may still encounter gaps.
- Turn off folder hiding to restore the original tree. Quick Explorer compatibility is optional. Existing user exclusions are preserved.
- Use the **Open recent files** command to show the list or pair it with File Explorer in My SideBar. When both histories are active the switch appears inside the view. Turning off both hides the view and retains its binding.
- Each list keeps 50 entries by default. Exclusions use one regular expression per line. Folder visibility is independent. Right-click a row to clear the current list or clear both in settings.
- The plugin saves vault-relative paths and the last chosen list to `recent-files.json` in the plugin directory. Sync tools may copy this file. Concurrent histories from multiple devices are not merged.

#### MyPlugins
- Configure plugin loading modes in settings
- Plugins will automatically load with the specified delay on startup.
- Switching mobile profiles reschedules pending starts according to the new rules. Plugins already running keep their current state.

#### MyStatusBar
- Configure element order and visibility in settings. Items keep their existing IDs when another item of the same type appears at the start of the bar.

#### MySideBar
- Enable **Auto Hide** for hover expansion. With both sides linked, moving between them or typing in a sidebar search field keeps temporary sidebars open. After you leave, only temporary sidebars close.
- **Contextual Groups**: Click "Add Group" to bind two views (e.g. Explorer + Outline).

---

## 🌐 Internationalization

Workspace Assistant supports multiple languages:
- 🇬🇧 English
- 🇨🇳 简体中文 (Simplified Chinese)

The language will automatically match your Obsidian interface language.

---

## 🙏 Acknowledgments

Workspace Assistant integrates and enhances the work of several amazing plugin developers. We are deeply grateful to:

### Original Plugin Authors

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

## 📄 License

The combined release is distributed under [GPL-3.0-only](LICENSE). Randy Allen's
original contributions are also available under the [MIT License](licenses/Workspace-Assistant-MIT.txt).
The [third-party notices](THIRD_PARTY_NOTICES.md) identify the upstream terms and
the corresponding source available with each Release.
