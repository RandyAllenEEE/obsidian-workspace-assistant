# Workspace Assistant license and source notices

The combined Workspace Assistant release is distributed under GPL-3.0-only.
The complete text is in [LICENSE](LICENSE). The corresponding source, dependency
lockfile and build configuration are available in the **Source code** archive
of the same [GitHub Release](https://github.com/RandyAllenEEE/obsidian-workspace-assistant/releases)
as the installed bundle. To build the bundle, run `npm ci` and `npm run build`.

Randy Allen's original contributions remain available under the
[MIT License](licenses/Workspace-Assistant-MIT.txt). The incorporated and
modified upstream material retains its notices and terms.

| Upstream project | Workspace Assistant component | License and notices |
| --- | --- | --- |
| [Status Bar Organizer](https://github.com/Opisek/obsidian-statusbar-organizer) by Kacper Darowski | `src/statusbar/` and associated styles | [GPL-3.0](LICENSE) |
| [MySnippets](https://github.com/chetachiezikeuzor/MySnippets-Plugin) by chetachiezikeuzor and contributors | `src/snippets/` and associated styles | [MPL-2.0](licenses/MySnippets-MPL-2.0.txt) |
| [Hide Folders](https://github.com/JonasDoesThings/obsidian-hide-folders) by Jonas Lorenz | `src/files/features/hide-folders/` includes per-view filtering adapted from [1.6.1](https://github.com/JonasDoesThings/obsidian-hide-folders/tree/1.6.1) with an independent fallback for each view | [MIT](licenses/Hide-Folders-MIT.txt) |
| [Recent Files 1.7.10](https://github.com/tgrosinger/recent-files-obsidian/tree/1.7.10) by Tony Grosinger | `src/files/features/recent-files/` and related styles, adapted December 2026 for separate opened and edited lists, storage, localization and sidebar integration | [GPL-3.0](LICENSE) |
| [Lazy Plugin Loader](https://github.com/alangrainger/obsidian-lazy-plugins) by Alan Grainger and contributors | `src/plugins/` and use of Node’s built-in module list in the build, following [1.0.24](https://github.com/alangrainger/obsidian-lazy-plugins/tree/1.0.24) | [MIT](licenses/Lazy-Plugin-Loader-MIT.txt) |
| [Quick Peek Sidebar](https://github.com/bwya77/obsidian-quick-peek-sidebar) by Bradley Wyatt | `src/sidebar/features/auto-hide.ts` and related styles incorporate hover behavior from [1.0.5](https://github.com/bwya77/obsidian-quick-peek-sidebar/tree/1.0.5) with separate handling for manually docked sides | [MIT](licenses/Quick-Peek-Sidebar-MIT.txt) |

The status bar and snippet integrations were also reviewed against [Status Bar Organizer 2.1.5](https://github.com/Opisek/obsidian-statusbar-organizer/tree/2.1.5) and [MySnippets 1.2.3](https://github.com/chetachiezikeuzor/MySnippets-Plugin/tree/1.2.3). These versions identify the review references. Workspace Assistant maintains its own settings and lifecycle code.

The MPL-covered source remains available under MPL-2.0 and is additionally
distributed under GPL-3.0 when included in this larger work, under MPL-2.0
section 3.3. Source modifications include integration into Workspace Assistant
and changes to settings, lifecycle handling and localization.
