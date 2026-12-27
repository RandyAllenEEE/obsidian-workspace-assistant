# Testing Workspace Assistant

## Automated checks

Use Node.js 24 and a fresh checkout. Python 3 must be available as `python` for packaging. Run the commands from the repository root. The staging directory must be new for each run.

```sh
npm ci
npm audit --omit=optional
npm test
npm test -- --sequence.shuffle --sequence.seed=312
npx tsc --noEmit
node .github/scripts/release.mjs verify
npm run build
node .github/scripts/release.mjs stage build build/release-check
```

To investigate order-dependent failures, rerun the shuffled suite with the same seed. The staging check validates the plugin files, parses the bundle with Node and builds the license archive. Its output should contain only `main.js`, `manifest.json`, `styles.css` and `license-notices.zip`.

## Desktop checks in a disposable vault

Use a separate test vault and the default theme. Record the application version, language, viewport width and plugin version. Install only the three plugin files. Use disposable notes for the editing checks. Keep the standalone Recent Files plugin disabled.

| Area | Action | Expected result |
| --- | --- | --- |
| Settings | Launch with Chinese as the interface language. Open the plugin settings in a separate settings window and search for 工作区助手. | The sidebar entry, page title, search results and installed plugin card show 工作区助手. The card description is in Chinese. |
| Lifecycle | Disable and re-enable the plugin. Repeat in English after restarting. | The settings entry disappears on disable and returns once on enable. English uses Workspace Assistant. The file on disk retains its English name and original ID. |
| File Explorer | Put a folder named Attachments between two visible folders. Select a note inside it, hide it and scroll a long list. | No empty row appears on supported views. The arrow keys skip the hidden folder. The open note remains readable and the hidden selection clears. |
| Rule changes | Add a suffix rule and rename a folder into and out of the rule. Move the folder and reopen File Explorer. | Each view reflects the current path. Disabling the module restores the tree. |
| Histories | Open a note, edit it and immediately save. Edit another and immediately switch back. Toggle folder hiding. | Both histories persist separately. Hover shows the vault path. Merely opening a note does not count as an edit. |
| Sidebars | Enable both hover triggers, linked sides and overlay mode. Pin the left side, hover the right and then reverse sides. | During hover the editor width stays constant. Manual expansion reserves space. Leaving the editor edge closes only temporary sides after the configured delay. |
| Focus | Cross between linked sides, type into a sidebar input and use a menu. Move focus back to the editor. | The menu and input stay usable. Only temporary sidebars close on return. |
| Snippets | Create a CSS file with a suffix, submit twice, then reuse its name for a different draft. | Exactly one file exists. Its contents are unchanged by the duplicate and the rejected draft is retained. |
| Status bar | Load similar status items at different times and reorder or hide one. | Existing items keep their individual order and visibility. |

Record mobile profile changes, third-party themes and Quick Explorer separately when those environments are available. The simulated tests cover startup rescheduling, view-specific fallback and popup restoration. A desktop run alone cannot establish behavior on a mobile device.
