/*
Workspace Assistant is distributed under GPL-3.0-only.
See LICENSE, THIRD_PARTY_NOTICES.md and the source archive in the matching release:
https://github.com/RandyAllenEEE/obsidian-workspace-assistant/releases
*/

var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => AssistantPlugin
});
module.exports = __toCommonJS(main_exports);

// src/utils/settings/module-toggle.ts
var states = /* @__PURE__ */ new WeakMap();
function moduleToggle(owner, current, feature, available = () => true) {
  var _a;
  const state = (_a = states.get(feature)) != null ? _a : { revision: 0, applied: current().enabled, running: Promise.resolve() };
  states.set(feature, state);
  return async (enabled) => {
    if (owner.settingsWriter.isClosed())
      return;
    const requested = ++state.revision;
    current().enabled = enabled;
    try {
      await owner.saveSettings();
    } finally {
      const update = state.running.then(async () => {
        var _a2;
        if (owner.settingsWriter.isClosed() || requested !== state.revision || current().enabled !== enabled || enabled && !available())
          return;
        if (state.applied === enabled) {
          if (enabled)
            await ((_a2 = feature.syncFeatures) == null ? void 0 : _a2.call(feature));
          return;
        }
        if (enabled)
          await feature.onload();
        else
          feature.onunload();
        state.applied = enabled;
      });
      state.running = update.catch(() => void 0);
      await update;
    }
  };
}

// src/utils/settings/lifecycle.ts
var import_obsidian = require("obsidian");

// src/utils/settings/save-queue.ts
function batch() {
  let resolve;
  let reject;
  const promise = new Promise((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}
var SaveQueue = class {
  constructor(snapshot, persist, report, clone = (value) => JSON.parse(JSON.stringify(value))) {
    this.snapshot = snapshot;
    this.persist = persist;
    this.report = report;
    this.clone = clone;
    this.revision = 0;
    this.saved = 0;
    this.retried = -1;
    this.closed = false;
    this.retryReported = false;
  }
  isClosed() {
    return this.closed;
  }
  hasPendingChanges() {
    return this.revision !== this.saved;
  }
  request(delay = 0) {
    var _a;
    if (this.closed)
      return Promise.reject(new SaveError());
    this.revision++;
    const next = (_a = this.pending) != null ? _a : this.pending = batch();
    this.cancelTimer();
    if (delay > 0) {
      this.timer = setTimeout(() => {
        this.timer = void 0;
        this.start();
      }, delay);
    } else {
      this.start();
    }
    return next.promise;
  }
  flush() {
    var _a;
    this.cancelTimer();
    if (!this.hasPendingChanges())
      return Promise.resolve();
    if (!this.pending && !this.active) {
      if (this.retried === this.revision)
        return Promise.reject(this.failure);
      this.retried = this.revision;
      this.pending = batch();
    }
    const last = (_a = this.pending) != null ? _a : this.active;
    this.start();
    if (!last)
      return Promise.resolve();
    const target = this.revision;
    return last.promise.catch((error) => {
      if (this.revision === target && (this.retried !== target || this.active))
        return this.flush();
      throw error;
    });
  }
  stop() {
    this.closed = true;
    return this.flush();
  }
  cancelTimer() {
    if (this.timer !== void 0)
      clearTimeout(this.timer);
    this.timer = void 0;
  }
  start() {
    if (this.active || !this.pending || this.timer !== void 0)
      return;
    this.active = this.pending;
    this.pending = void 0;
    void this.run(this.active, this.revision);
  }
  async run(current, revision) {
    var _a;
    try {
      await this.persist(this.clone(this.snapshot()));
      this.saved = revision;
      this.failure = void 0;
      this.retryReported = false;
      current.resolve();
    } catch (e) {
      const retry = this.retried === revision;
      const notify = !this.failure || retry && !this.retryReported;
      if (retry)
        this.retryReported = true;
      this.failure = new SaveError();
      current.reject(this.failure);
      if (notify)
        (_a = this.report) == null ? void 0 : _a.call(this, retry);
    } finally {
      this.active = void 0;
      this.start();
    }
  }
};
var SaveError = class extends Error {
  constructor() {
    super("Settings could not be saved");
  }
};

// src/i18n/helpers.ts
var obsidian = __toESM(require("obsidian"));

// src/i18n/locales/en.ts
var en_default = {
  // General
  "Feature is disabled.": "Feature is disabled.",
  "Workspace Assistant Settings": "Workspace Assistant Settings",
  // My Files
  "My Files": "My Files",
  "Loading Hide Folders": "Loading Hide Folders",
  "Unloading Hide Folders": "Unloading Hide Folders",
  "Recent files": "Recent files",
  "Recently opened": "Recently opened",
  "Recently edited": "Recently edited",
  "Track recently opened files": "Track recently opened files",
  "Track recently edited files": "Track recently edited files",
  "The list switch appears when both histories are enabled.": "The list switch appears when both histories are enabled.",
  "Maximum files per list": "Maximum files per list",
  "Excluded file paths": "Excluded file paths",
  "Excluded frontmatter tags": "Excluded frontmatter tags",
  "One regular expression per line. Applies to both lists.": "One regular expression per line. Applies to both lists.",
  "Exclude bookmarked files": "Exclude bookmarked files",
  "Clear all recent files": "Clear all recent files",
  "Removes both histories. Files in your vault are kept.": "Removes both histories. Files in your vault are kept.",
  "Clear both lists": "Clear both lists",
  "Enter a positive integer.": "Enter a positive integer.",
  "Invalid exclusion pattern. The previous filters are still active.": "Invalid exclusion pattern. The previous filters are still active.",
  "Could not save recent files. Check the history file.": "Could not save recent files. Check the history file.",
  "Cannot read recent-files.json. History will only be kept in memory.": "Cannot read recent-files.json. History will only be kept in memory.",
  "Recent files view unavailable. Disable the standalone Recent Files plugin and restart.": "Recent files view unavailable. Disable the standalone Recent Files plugin and restart.",
  "Open recent files": "Open recent files",
  "Clear current list": "Clear current list",
  "Remove from list": "Remove from list",
  "No recently opened files": "No recently opened files",
  "No recently edited files": "No recently edited files",
  "File no longer exists.": "File no longer exists.",
  "Open in new tab": "Open in new tab",
  "Toggle visibility of hidden folders": "Toggle visibility of hidden folders",
  "Show hidden folders": "Show hidden folders",
  "Hide hidden folders again": "Hide hidden folders again",
  "Configured folders are hidden": "Configured folders are hidden",
  "Attachment Folder Names": "Attachment Folder Names",
  "Enter folder names to hide, one per line. Use 'endswith::' or 'startswith::' for prefix/suffix matching.": "Enter folder names to hide, one per line. Use 'endswith::' or 'startswith::' for prefix/suffix matching.",
  "Match path case-insensitive": "Match path case-insensitive",
  "Hide configured folders": "Hide configured folders",
  "Add hidden folders to Obsidian ignore list": "Add hidden folders to Obsidian ignore list",
  "Hide bottom status bar indicator text": "Hide bottom status bar indicator text",
  "Experimental & Unstable Settings": "Experimental & Unstable Settings",
  "Enable compatibility with Quick Explorer": "Enable compatibility with Quick Explorer",
  "Folders to hide": "Folders to hide",
  "The names of the folders to hide, one per line. Either exact folder-names, startsWith::FOLDERPREFIX, or endsWith::FOLDERSUFFIX": "The names of the folders to hide, one per line. Either exact folder-names, startsWith::FOLDERPREFIX, or endsWith::FOLDERSUFFIX",
  "attachments\\nendsWith::_attachments": "attachments\\nendsWith::_attachments",
  "Ignore Upper/lowercase": "Ignore Upper/lowercase",
  "If enabled, 'SOMEFOLDER', 'someFolder', or 'sOmeFoldEr' will all be treated the same and matched.": "If enabled, 'SOMEFOLDER', 'someFolder', or 'sOmeFoldEr' will all be treated the same and matched.",
  "Hide folders": "Hide folders",
  "If the configured folders should be hidden or not": "If the configured folders should be hidden or not",
  "Add Hidden Folders to Obsidian Exclusion-List": "Add Hidden Folders to Obsidian Exclusion-List",
  "Excluded files will be hidden in Search, Graph View, and Unlinked Mentions, less noticeable in Quick Switcher and link suggestions.": "Excluded files will be hidden in Search, Graph View, and Unlinked Mentions, less noticeable in Quick Switcher and link suggestions.",
  'Hide bottom status-bar "Folders are Hidden" indicator': 'Hide bottom status-bar "Folders are Hidden" indicator',
  "If enable there will be no bottom-bar indicator-text telling you if this plugin is active.": "If enable there will be no bottom-bar indicator-text telling you if this plugin is active.",
  "[EXPERIMENTAL] Compatibility: quick-explorer by pjeby": "[EXPERIMENTAL] Compatibility: quick-explorer by pjeby",
  "[WARNING: UNSTABLE] Also hide hidden folders in the https://github.com/pjeby/quick-explorer plugin. Not affiliated with quick-explorer's author.": "[WARNING: UNSTABLE] Also hide hidden folders in the https://github.com/pjeby/quick-explorer plugin. Not affiliated with quick-explorer's author.",
  // My Plugins
  "My Plugins": "My Plugins",
  "Loading Workspace Assistant...": "Loading Workspace Assistant...",
  "Loading Settings...": "Loading Settings...",
  "Unloading Workspace Assistant...": "Unloading Workspace Assistant...",
  "Starting {id} after a {type} delay": "Starting {id} after a {type} delay",
  "Failed to load plugin {id} after delay:": "Failed to load plugin {id} after delay:",
  "Dual Configurations": "Dual Configurations",
  "Separated configuration for desktop and mobile.": "Separated configuration for desktop and mobile.",
  "Show Console Log": "Show Console Log",
  "Show log in console when a plugin is loaded.": "Show log in console when a plugin is loaded.",
  "Short Delay Duration (s)": "Short Delay Duration (s)",
  "Long Delay Duration (s)": "Long Delay Duration (s)",
  "Default Startup Type": "Default Startup Type",
  "Startup type used when a plugin is not configured.": "Startup type used when a plugin is not configured.",
  "Show Descriptions": "Show Descriptions",
  "Show plugin descriptions in the list.": "Show plugin descriptions in the list.",
  "Set the delay for all plugins at once": "Set the delay for all plugins at once",
  "Select a startup type to apply to all plugins.": "Select a startup type to apply to all plugins.",
  "Search plugins...": "Search plugins...",
  "All": "All",
  "Instant": "Instant",
  "Short": "Short",
  "Long": "Long",
  "Disabled": "Disabled",
  "Separate desktop/mobile configuration": "Separate desktop/mobile configuration",
  "Enable this if you want to have different settings depending whether you're using a desktop or mobile device. All of the settings below can be configured differently on desktop and mobile. You're currently using the {device} settings.": "Enable this if you want to have different settings depending whether you're using a desktop or mobile device. All of the settings below can be configured differently on desktop and mobile. You're currently using the {device} settings.",
  "Short delay (seconds)": "Short delay (seconds)",
  "Long delay (seconds)": "Long delay (seconds)",
  "Default startup type for new plugins": "Default startup type for new plugins",
  "Nothing configured": "Nothing configured",
  "Show plugin descriptions": "Show plugin descriptions",
  "Set all plugins to be:": "Set all plugins to be:",
  "Plugins": "Plugins",
  "Filter by: ": "Filter by: ",
  "Type to filter list": "Type to filter list",
  "\u26D4 Disable plugin": "\u26D4 Disable plugin",
  "\u26A1 Instant": "\u26A1 Instant",
  "\u231A Short delay": "\u231A Short delay",
  "\u{1F4A4} Long delay": "\u{1F4A4} Long delay",
  "{id} after a {type} delay": "{id} after a {type} delay",
  "My Status Bar": "My Status Bar",
  "Drag to reorder": "Drag to reorder",
  "Visibility": "Visibility",
  "Remove orphan": "Remove orphan",
  "This element is currently not present in the status bar.": "This element is currently not present in the status bar.",
  "Drag to reorder ribbon icons. Click eye icon to toggle visibility.": "Drag to reorder ribbon icons. Click eye icon to toggle visibility.",
  "No ribbon elements found yet.": "No ribbon elements found yet.",
  // My Snippets
  "My Snippets": "My Snippets",
  "Loading MySnippets module...": "Loading MySnippets module...",
  "Unloading MySnippets module...": "Unloading MySnippets module...",
  "Open snippets in status bar": "Open snippets in status bar",
  "Create new CSS snippet": "Create new CSS snippet",
  "Configure Snippets": "Configure Snippets",
  "Glass Style": "Glass Style",
  "Turn on frosted glass for the status bar menu.": "Turn on frosted glass for the status bar menu.",
  "Open Script after Creation": "Open Script after Creation",
  "Open the CSS file automatically after creating a new snippet.": "Open the CSS file automatically after creating a new snippet.",
  "Enable/Disable after Creation": "Enable/Disable after Creation",
  "Set the snippet to enabled or disabled by default after creation.": "Set the snippet to enabled or disabled by default after creation.",
  "Script Template": "Script Template",
  "Template for new CSS snippets.": "Template for new CSS snippets.",
  "Show Status Bar Icon": "Show Status Bar Icon",
  "Toggle the visibility of the snippets icon in the status bar.": "Toggle the visibility of the snippets icon in the status bar.",
  "Manage Snippets": "Manage Snippets",
  "Scan Snippets": "Scan Snippets",
  "Scan and refresh CSS snippet list": "Scan and refresh CSS snippet list",
  "Glass menu effect": "Glass menu effect",
  "Choose to change the background from the secondary background color of your theme to a glass background.": "Choose to change the background from the secondary background color of your theme to a glass background.",
  "Auto open new snippet": "Auto open new snippet",
  "Choose whether or not to open CSS snippet files immeditaley after creating them. It will open in your default app.": "Choose whether or not to open CSS snippet files immeditaley after creating them. It will open in your default app.",
  "Set new snippet status": "Set new snippet status",
  "Choose whether or not to have newly created CSS snippet files toggled on automatically upon creation.": "Choose whether or not to have newly created CSS snippet files toggled on automatically upon creation.",
  "CSS snippet template": "CSS snippet template",
  "Set default CSS styling as a template for new CSS files you choose to create.": "Set default CSS styling as a template for new CSS files you choose to create.",
  "If you like this Plugin and are considering donating to support continued development, use the buttons below!": "If you like this Plugin and are considering donating to support continued development, use the buttons below!",
  "No CSS snippets found.": "No CSS snippets found.",
  "Buy me a coffee": "Buy me a coffee",
  "Created by ": "Created by ",
  "Open snippet": "Open snippet",
  "Actions": "Actions",
  "Reload snippets": "Reload snippets",
  "Snippets reloaded": "Snippets reloaded",
  "Open snippets folder": "Open snippets folder",
  "Create a CSS Snippet": "Create a CSS Snippet",
  "CSS Snippet Title": "CSS Snippet Title",
  "Write the title for this CSS snippet file.": "Write the title for this CSS snippet file.",
  "CSS Snippet Styles": "CSS Snippet Styles",
  "Add in styling for this CSS snippet file.": "Add in styling for this CSS snippet file.",
  '"{fileName}.css" has been created!': '"{fileName}.css" has been created!',
  '"{fileName}.css" already exists.': '"{fileName}.css" already exists.',
  "Missing name for file": "Missing name for file",
  "Create Snippet": "Create Snippet",
  // MySideBar
  "My SideBar": "My SideBar",
  "Left Sidebar": "Left Sidebar",
  "Right Sidebar": "Right Sidebar",
  "Auto Hide": "Auto Hide",
  "Coming Soon": "Coming Soon",
  "Settings for Left Sidebar control will be here.": "Settings for Left Sidebar control will be here.",
  "Settings for Right Sidebar control will be here.": "Settings for Right Sidebar control will be here.",
  "Left sidebar hover": "Left sidebar hover",
  "Enables the expansion and collapsing of the left sidebar on hover.": "Enables the expansion and collapsing of the left sidebar on hover.",
  "Right sidebar hover": "Right sidebar hover",
  "Enables the expansion and collapsing of the right sidebar on hover. Only collapses the right panel unless you have a right ribbon.": "Enables the expansion and collapsing of the right sidebar on hover. Only collapses the right panel unless you have a right ribbon.",
  "Sync left and right": "Sync left and right",
  "If enabled, hovering over the right sidebar will also expand the left sidebar at the same time, and vice versa. (Left and Right sidebar must both be enabled above)": "If enabled, hovering over the right sidebar will also expand the left sidebar at the same time, and vice versa. (Left and Right sidebar must both be enabled above)",
  "Overlay mode": "Overlay mode",
  "When enabled, sidebars will slide over the main content without affecting the layout. When disabled, sidebars will expand by pushing content.": "When enabled, sidebars will slide over the main content without affecting the layout. When disabled, sidebars will expand by pushing content.",
  "Behavior": "Behavior",
  "Left sidebar pixel trigger": "Left sidebar pixel trigger",
  "Specify the number of pixels from the left edge of the editor that will trigger the left sidebar to open on hover (must be greater than 0)": "Specify the number of pixels from the left edge of the editor that will trigger the left sidebar to open on hover (must be greater than 0)",
  "Right sidebar pixel trigger": "Right sidebar pixel trigger",
  "Specify the number of pixels from the right edge of the editor that will trigger the right sidebar to open on hover (must be greater than 0)": "Specify the number of pixels from the right edge of the editor that will trigger the right sidebar to open on hover (must be greater than 0)",
  "Timing": "Timing",
  "Sidebar collapse delay": "Sidebar collapse delay",
  "The delay in milliseconds before the sidebar collapses after the mouse has left. Enter '0' to disable delay.": "The delay in milliseconds before the sidebar collapses after the mouse has left. Enter '0' to disable delay.",
  "Sidebar expand delay": "Sidebar expand delay",
  "The delay in milliseconds before the sidebar expands after hovering. Default is 200ms.": "The delay in milliseconds before the sidebar expands after hovering. Default is 200ms.",
  "Expand/collapse animation speed": "Expand/collapse animation speed",
  "The speed of the sidebar expand/collapse animation in milliseconds.": "The speed of the sidebar expand/collapse animation in milliseconds.",
  "Appearance": "Appearance",
  "Left sidebar maximum width": "Left sidebar maximum width",
  "Specify the maximum width in pixels for the left sidebar when expanded": "Specify the maximum width in pixels for the left sidebar when expanded",
  "Right sidebar maximum width": "Right sidebar maximum width",
  "Specify the maximum width in pixels for the right sidebar when expanded": "Specify the maximum width in pixels for the right sidebar when expanded",
  "Ribbon Buttons": "Ribbon Buttons",
  "Startup Display Delay": "Startup Display Delay",
  "Delay in milliseconds before showing ribbon icons on startup. If 'My Plugins' is enabled, this acts as a buffer time added to the max plugin load delay.": "Delay in milliseconds before showing ribbon icons on startup. If 'My Plugins' is enabled, this acts as a buffer time added to the max plugin load delay.",
  "Sidebar Tabs": "Sidebar Tabs",
  "Manage placement of sidebar tabs (like File Explorer, Search).": "Manage placement of sidebar tabs (like File Explorer, Search).",
  "Scan Current Layout": "Scan Current Layout",
  "Scan and apply": "Scan and save current sidebar layout",
  "Scan": "Scan",
  "Hidden": "Hidden",
  "Default": "Default",
  "Move to Left Sidebar": "Move to Left Sidebar",
  "Move to Right Sidebar": "Move to Right Sidebar",
  "Hide Tab": "Hide Tab",
  "Show Tab": "Show Tab",
  "Unknown Tab": "Unknown Tab",
  // Contextual Groups
  "Contextual Groups": "Contextual Groups",
  "Contextual Groups Description": "Bind a secondary view (Slave) to a primary view (Master). When you active Master, Slave appears split at bottom. The Master tab will show a composite identity.",
  "Add New Group": "Add New Group",
  "Master View ID": "Master View ID (e.g. file-explorer)",
  "Slave View ID": "Slave View ID (e.g. outline)",
  "Group Name": "Group Name (Optional)",
  "Group Icon": "Group Icon (Lucide name)",
  "Add Binding": "Add Binding",
  "Delete": "Delete",
  "Error: Same Side": "Error: Master and Slave must be on the same sidebar.",
  "Error: Invalid ID": "Error: Invalid View ID or View not found in settings.",
  "Binding Removed": "Binding removed because one of the views changed sides.",
  // Group Modal & New UI
  "Create a new contextual group binding": "Create a new contextual group binding",
  "The view ID of the main tab (will be replaced by the group tab)": "The view ID of the main tab (will be replaced by the group tab)",
  "The view ID of the split tab (hidden until group is active)": "The view ID of the split tab (hidden until group is active)",
  "Name to display on the tab": "Name to display on the tab",
  "SVG Code or Lucide Icon Name": "SVG Code or Lucide Icon Name",
  "Add Group": "Add Group",
  "Unbind": "Unbind",
  "Error: Master ID already bound": "Error: This Master View ID is already bound in another group."
};

// src/i18n/locales/zh.ts
var zh_default = {
  // General
  "Feature is disabled.": "\u529F\u80FD\u5DF2\u7981\u7528\u3002",
  "Workspace Assistant Settings": "Workspace Assistant \u8BBE\u7F6E",
  // My Files
  "My Files": "\u6211\u7684\u6587\u4EF6",
  "Loading Hide Folders": "\u6B63\u5728\u52A0\u8F7D\u9690\u85CF\u6587\u4EF6\u5939",
  "Unloading Hide Folders": "\u6B63\u5728\u5378\u8F7D\u9690\u85CF\u6587\u4EF6\u5939",
  "Recent files": "\u6700\u8FD1\u6587\u4EF6",
  "Recently opened": "\u6700\u8FD1\u6253\u5F00",
  "Recently edited": "\u6700\u8FD1\u7F16\u8F91",
  "Track recently opened files": "\u8BB0\u5F55\u6700\u8FD1\u6253\u5F00",
  "Track recently edited files": "\u8BB0\u5F55\u6700\u8FD1\u7F16\u8F91",
  "The list switch appears when both histories are enabled.": "\u4E24\u79CD\u8BB0\u5F55\u90FD\u5F00\u542F\u65F6\uFF0C\u5728\u6700\u8FD1\u6587\u4EF6\u89C6\u56FE\u4E2D\u663E\u793A\u5207\u6362\u6309\u94AE\u3002",
  "Maximum files per list": "\u6BCF\u4E2A\u5217\u8868\u7684\u6700\u5927\u8BB0\u5F55\u6570\u91CF",
  "Excluded file paths": "\u6392\u9664\u6587\u4EF6\u8DEF\u5F84",
  "Excluded frontmatter tags": "\u6392\u9664\u7B14\u8BB0\u5C5E\u6027\u4E2D\u7684\u6807\u7B7E",
  "One regular expression per line. Applies to both lists.": "\u6BCF\u884C\u4E00\u4E2A\u6B63\u5219\u8868\u8FBE\u5F0F\uFF0C\u540C\u65F6\u5E94\u7528\u4E8E\u4E24\u4E2A\u5217\u8868\u3002",
  "Exclude bookmarked files": "\u6392\u9664\u5DF2\u6DFB\u52A0\u4E66\u7B7E\u7684\u6587\u4EF6",
  "Clear all recent files": "\u6E05\u7A7A\u5386\u53F2\u8BB0\u5F55",
  "Removes both histories. Files in your vault are kept.": "\u6E05\u7A7A\u6700\u8FD1\u6253\u5F00\u548C\u6700\u8FD1\u7F16\u8F91\u7684\u8BB0\u5F55\uFF0C\u4FDD\u7559\u5E93\u4E2D\u7684\u6587\u4EF6\u3002",
  "Clear both lists": "\u6E05\u7A7A\u4E24\u4E2A\u5217\u8868",
  "Enter a positive integer.": "\u8BF7\u8F93\u5165\u6B63\u6574\u6570\u3002",
  "Invalid exclusion pattern. The previous filters are still active.": "\u6392\u9664\u89C4\u5219\u4E0D\u662F\u6709\u6548\u7684\u6B63\u5219\u8868\u8FBE\u5F0F\uFF0C\u5DF2\u4FDD\u7559\u539F\u6709\u89C4\u5219\u3002",
  "Could not save recent files. Check the history file.": "\u6700\u8FD1\u6587\u4EF6\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5386\u53F2\u6587\u4EF6\u3002",
  "Cannot read recent-files.json. History will only be kept in memory.": "\u65E0\u6CD5\u8BFB\u53D6 recent-files.json\uFF0C\u672C\u6B21\u8FD0\u884C\u7684\u8BB0\u5F55\u5C06\u4EC5\u4FDD\u5B58\u5728\u5185\u5B58\u4E2D\u3002",
  "Recent files view unavailable. Disable the standalone Recent Files plugin and restart.": "\u6700\u8FD1\u6587\u4EF6\u89C6\u56FE\u6CE8\u518C\u5931\u8D25\uFF0C\u8BF7\u505C\u7528\u72EC\u7ACB\u7684 Recent Files \u63D2\u4EF6\u5E76\u91CD\u542F\u3002",
  "Open recent files": "\u6253\u5F00\u6700\u8FD1\u6587\u4EF6\u89C6\u56FE",
  "Clear current list": "\u6E05\u7A7A\u5F53\u524D\u5217\u8868",
  "Remove from list": "\u4ECE\u5217\u8868\u79FB\u9664",
  "No recently opened files": "\u6682\u65E0\u6700\u8FD1\u6253\u5F00\u7684\u6587\u4EF6",
  "No recently edited files": "\u6682\u65E0\u6700\u8FD1\u7F16\u8F91\u7684\u6587\u4EF6",
  "File no longer exists.": "\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\u3002",
  "Open in new tab": "\u5728\u65B0\u6807\u7B7E\u9875\u4E2D\u6253\u5F00",
  "Toggle visibility of hidden folders": "\u5207\u6362\u9690\u85CF\u6587\u4EF6\u5939\u7684\u53EF\u89C1\u6027",
  "Show hidden folders": "\u663E\u793A\u9690\u85CF\u6587\u4EF6\u5939",
  "Hide hidden folders again": "\u518D\u6B21\u9690\u85CF\u6587\u4EF6\u5939",
  "Configured folders are hidden": "\u5DF2\u914D\u7F6E\u7684\u6587\u4EF6\u5939\u5DF2\u9690\u85CF",
  "Attachment Folder Names": "\u9644\u4EF6\u6587\u4EF6\u5939\u540D\u79F0",
  "Enter folder names to hide, one per line. Use 'endswith::' or 'startswith::' for prefix/suffix matching.": "\u8F93\u5165\u8981\u9690\u85CF\u7684\u6587\u4EF6\u5939\u540D\u79F0\uFF0C\u6BCF\u884C\u4E00\u4E2A\u3002\u4F7F\u7528 'endswith::' \u6216 'startswith::' \u8FDB\u884C\u524D\u540E\u7F00\u5339\u914D\u3002",
  "Match path case-insensitive": "\u8DEF\u5F84\u5339\u914D\u4E0D\u533A\u5206\u5927\u5C0F\u5199",
  "Hide configured folders": "\u9690\u85CF\u914D\u7F6E\u7684\u6587\u4EF6\u5939",
  "Add hidden folders to Obsidian ignore list": "\u5C06\u9690\u85CF\u6587\u4EF6\u5939\u6DFB\u52A0\u5230 Obsidian \u5FFD\u7565\u5217\u8868",
  "Hide bottom status bar indicator text": "\u9690\u85CF\u5E95\u90E8\u72B6\u6001\u680F\u6307\u793A\u6587\u5B57",
  "Experimental & Unstable Settings": "\u5B9E\u9A8C\u6027 & \u4E0D\u7A33\u5B9A\u8BBE\u7F6E",
  "Enable compatibility with Quick Explorer": "\u542F\u7528\u4E0E Quick Explorer \u7684\u517C\u5BB9\u6027",
  "Folders to hide": "\u8981\u9690\u85CF\u7684\u6587\u4EF6\u5939",
  "The names of the folders to hide, one per line. Either exact folder-names, startsWith::FOLDERPREFIX, or endsWith::FOLDERSUFFIX": "\u8981\u9690\u85CF\u7684\u6587\u4EF6\u5939\u540D\u79F0\uFF0C\u6BCF\u884C\u4E00\u4E2A\u3002\u53EF\u4EE5\u662F\u7CBE\u786E\u7684\u6587\u4EF6\u5939\u540D\u79F0\uFF0C\u6216\u8005\u4F7F\u7528 startsWith::FOLDERPREFIX\u3001endsWith::FOLDERSUFFIX \u8FDB\u884C\u5339\u914D\u3002",
  "attachments\\nendsWith::_attachments": "attachments\\nendsWith::_attachments",
  "Ignore Upper/lowercase": "\u5FFD\u7565\u5927\u5C0F\u5199",
  "If enabled, 'SOMEFOLDER', 'someFolder', or 'sOmeFoldEr' will all be treated the same and matched.": "\u542F\u7528\u540E\uFF0C'SOMEFOLDER'\u3001'someFolder' \u6216 'sOmeFoldEr' \u90FD\u5C06\u88AB\u89C6\u4E3A\u76F8\u540C\u5E76\u5339\u914D\u3002",
  "Hide folders": "\u9690\u85CF\u6587\u4EF6\u5939",
  "If the configured folders should be hidden or not": "\u662F\u5426\u9690\u85CF\u5DF2\u914D\u7F6E\u7684\u6587\u4EF6\u5939",
  "Add Hidden Folders to Obsidian Exclusion-List": "\u5C06\u9690\u85CF\u6587\u4EF6\u5939\u6DFB\u52A0\u5230 Obsidian \u6392\u9664\u5217\u8868",
  "Excluded files will be hidden in Search, Graph View, and Unlinked Mentions, less noticeable in Quick Switcher and link suggestions.": "\u6392\u9664\u7684\u6587\u4EF6\u5C06\u5728\u641C\u7D22\u3001\u5173\u7CFB\u56FE\u8C31\u548C\u53CD\u5411\u94FE\u63A5\u4E2D\u9690\u85CF\uFF0C\u5E76\u4E14\u5728\u5FEB\u901F\u5207\u6362\u548C\u94FE\u63A5\u5EFA\u8BAE\u4E2D\u4E0D\u90A3\u4E48\u663E\u773C\u3002",
  'Hide bottom status-bar "Folders are Hidden" indicator': '\u9690\u85CF\u5E95\u90E8\u72B6\u6001\u680F "\u6587\u4EF6\u5939\u5DF2\u9690\u85CF" \u6307\u793A\u5668',
  "If enable there will be no bottom-bar indicator-text telling you if this plugin is active.": "\u542F\u7528\u540E\uFF0C\u5E95\u90E8\u72B6\u6001\u680F\u5C06\u4E0D\u518D\u663E\u793A\u6B64\u63D2\u4EF6\u662F\u5426\u6D3B\u8DC3\u7684\u6307\u793A\u6587\u672C\u3002",
  "[EXPERIMENTAL] Compatibility: quick-explorer by pjeby": "[\u5B9E\u9A8C\u6027] \u517C\u5BB9\u6027\uFF1Apjeby \u5F00\u53D1\u7684 quick-explorer",
  "[WARNING: UNSTABLE] Also hide hidden folders in the https://github.com/pjeby/quick-explorer plugin. Not affiliated with quick-explorer's author.": "[\u8B66\u544A\uFF1A\u4E0D\u7A33\u5B9A] \u540C\u65F6\u9690\u85CF https://github.com/pjeby/quick-explorer \u63D2\u4EF6\u4E2D\u7684\u9690\u85CF\u6587\u4EF6\u5939\u3002\u4E0E quick-explorer \u7684\u4F5C\u8005\u65E0\u5173\u3002",
  // My Plugins
  "My Plugins": "\u6211\u7684\u63D2\u4EF6",
  "Loading Workspace Assistant...": "\u6B63\u5728\u52A0\u8F7D Workspace Assistant...",
  "Loading Settings...": "\u6B63\u5728\u52A0\u8F7D\u8BBE\u7F6E...",
  "Unloading Workspace Assistant...": "\u6B63\u5728\u5378\u8F7D Workspace Assistant...",
  "Starting {id} after a {type} delay": "\u5EF6\u8FDF {type} \u540E\u542F\u52A8 {id}",
  "Failed to load plugin {id} after delay:": "\u5EF6\u8FDF\u540E\u52A0\u8F7D\u63D2\u4EF6 {id} \u5931\u8D25\uFF1A",
  "Dual Configurations": "\u53CC\u91CD\u914D\u7F6E",
  "Separated configuration for desktop and mobile.": "\u4E3A\u684C\u9762\u7AEF\u548C\u79FB\u52A8\u7AEF\u4F7F\u7528\u72EC\u7ACB\u7684\u914D\u7F6E\u3002",
  "Show Console Log": "\u663E\u793A\u63A7\u5236\u53F0\u65E5\u5FD7",
  "Show log in console when a plugin is loaded.": "\u63D2\u4EF6\u52A0\u8F7D\u65F6\u5728\u63A7\u5236\u53F0\u663E\u793A\u65E5\u5FD7\u3002",
  "Short Delay Duration (s)": "\u77ED\u5EF6\u8FDF\u65F6\u95F4 (\u79D2)",
  "Long Delay Duration (s)": "\u957F\u5EF6\u8FDF\u65F6\u95F4 (\u79D2)",
  "Default Startup Type": "\u9ED8\u8BA4\u542F\u52A8\u7C7B\u578B",
  "Startup type used when a plugin is not configured.": "\u5F53\u63D2\u4EF6\u672A\u914D\u7F6E\u65F6\u4F7F\u7528\u7684\u542F\u52A8\u7C7B\u578B\u3002",
  "Show Descriptions": "\u663E\u793A\u8BF4\u660E",
  "Show plugin descriptions in the list.": "\u5728\u5217\u8868\u4E2D\u663E\u793A\u63D2\u4EF6\u8BF4\u660E\u3002",
  "Set the delay for all plugins at once": "\u4E00\u6B21\u6027\u8BBE\u7F6E\u6240\u6709\u63D2\u4EF6\u7684\u5EF6\u8FDF",
  "Select a startup type to apply to all plugins.": "\u9009\u62E9\u4E00\u4E2A\u542F\u52A8\u7C7B\u578B\u5E76\u5E94\u7528\u5230\u6240\u6709\u63D2\u4EF6\u3002",
  "Search plugins...": "\u641C\u7D22\u63D2\u4EF6...",
  "All": "\u5168\u90E8",
  "Instant": "\u5373\u65F6",
  "Short": "\u77ED\u5EF6\u8FDF",
  "Long": "\u957F\u5EF6\u8FDF",
  "Disabled": "\u5DF2\u7981\u7528",
  "Separate desktop/mobile configuration": "\u5206\u79BB\u684C\u9762\u7AEF/\u79FB\u52A8\u7AEF\u914D\u7F6E",
  "Enable this if you want to have different settings depending whether you're using a desktop or mobile device. All of the settings below can be configured differently on desktop and mobile. You're currently using the {device} settings.": "\u5982\u679C\u5E0C\u671B\u6839\u636E\u60A8\u4F7F\u7528\u7684\u8BBE\u5907\uFF08\u684C\u9762\u6216\u79FB\u52A8\u7AEF\uFF09\u4F7F\u7528\u4E0D\u540C\u7684\u8BBE\u7F6E\uFF0C\u8BF7\u542F\u7528\u6B64\u9879\u3002\u4EE5\u4E0B\u6240\u6709\u8BBE\u7F6E\u90FD\u53EF\u4EE5\u5728\u684C\u9762\u548C\u79FB\u52A8\u7AEF\u72EC\u7ACB\u914D\u7F6E\u3002\u60A8\u5F53\u524D\u6B63\u5728\u4F7F\u7528 {device} \u8BBE\u7F6E\u3002",
  "Short delay (seconds)": "\u77ED\u5EF6\u8FDF (\u79D2)",
  "Long delay (seconds)": "\u957F\u5EF6\u8FDF (\u79D2)",
  "Default startup type for new plugins": "\u65B0\u63D2\u4EF6\u7684\u9ED8\u8BA4\u542F\u52A8\u7C7B\u578B",
  "Nothing configured": "\u672A\u914D\u7F6E\u5185\u5BB9",
  "Show plugin descriptions": "\u663E\u793A\u63D2\u4EF6\u8BF4\u660E",
  "Set all plugins to be:": "\u5C06\u6240\u6709\u63D2\u4EF6\u8BBE\u7F6E\u4E3A\uFF1A",
  "Plugins": "\u63D2\u4EF6",
  "Filter by: ": "\u8FC7\u6EE4\u65B9\u5F0F\uFF1A",
  "Type to filter list": "\u8F93\u5165\u4EE5\u8FC7\u6EE4\u5217\u8868",
  "\u26D4 Disable plugin": "\u26D4 \u7981\u7528\u63D2\u4EF6",
  "\u26A1 Instant": "\u26A1 \u5373\u65F6",
  "\u231A Short delay": "\u231A \u77ED\u5EF6\u8FDF",
  "\u{1F4A4} Long delay": "\u{1F4A4} \u957F\u5EF6\u8FDF",
  "{id} after a {type} delay": "\u5EF6\u8FDF {type} \u540E\u542F\u52A8 {id}",
  // My Status Bar
  "My Status Bar": "\u6211\u7684\u72B6\u6001\u680F",
  "Drag to reorder": "\u62D6\u62FD\u5E76\u6392\u5E8F",
  "Visibility": "\u53EF\u89C1\u6027",
  "Remove orphan": "\u79FB\u9664\u6B8B\u7559\u9879",
  "This element is currently not present in the status bar.": "\u8BE5\u5143\u7D20\u5F53\u524D\u4E0D\u5728\u72B6\u6001\u680F\u4E2D\u3002",
  "Drag to reorder ribbon icons. Click eye icon to toggle visibility.": "\u62D6\u52A8\u4EE5\u91CD\u65B0\u6392\u5E8F\u529F\u80FD\u533A\u56FE\u6807\u3002\u70B9\u51FB\u773C\u775B\u56FE\u6807\u4EE5\u5207\u6362\u53EF\u89C1\u6027\u3002",
  "No ribbon elements found yet.": "\u5C1A\u672A\u53D1\u73B0\u529F\u80FD\u533A\u5143\u7D20\u3002",
  // My Snippets
  "My Snippets": "\u6211\u7684\u7247\u6BB5",
  "Open snippets in status bar": "\u5728\u72B6\u6001\u680F\u6253\u5F00\u4EE3\u7801\u7247\u6BB5",
  "Create new CSS snippet": "\u521B\u5EFA\u65B0\u7684 CSS \u4EE3\u7801\u7247\u6BB5",
  "Configure Snippets": "\u914D\u7F6E\u4EE3\u7801\u7247\u6BB5",
  "Glass Style": "\u6BDB\u73BB\u7483\u6837\u5F0F",
  "Turn on frosted glass for the status bar menu.": "\u4E3A\u72B6\u6001\u680F\u83DC\u5355\u5F00\u542F\u6BDB\u73BB\u7483\u6548\u679C\u3002",
  "Open Script after Creation": "\u521B\u5EFA\u540E\u6253\u5F00\u811A\u672C",
  "Open the CSS file automatically after creating a new snippet.": "\u521B\u5EFA\u65B0\u7247\u6BB5\u540E\u81EA\u52A8\u6253\u5F00 CSS \u6587\u4EF6\u3002",
  "Enable/Disable after Creation": "\u521B\u5EFA\u540E\u542F\u7528/\u7981\u7528",
  "Set the snippet to enabled or disabled by default after creation.": "\u8BBE\u7F6E\u7247\u6BB5\u521B\u5EFA\u540E\u9ED8\u8BA4\u542F\u7528\u6216\u7981\u7528\u3002",
  "Script Template": "\u811A\u672C\u6A21\u677F",
  "Template for new CSS snippets.": "\u65B0 CSS \u7247\u6BB5\u7684\u6A21\u677F\u3002",
  "Show Status Bar Icon": "\u663E\u793A\u72B6\u6001\u680F\u56FE\u6807",
  "Toggle the visibility of the snippets icon in the status bar.": "\u5207\u6362\u72B6\u6001\u680F\u7247\u6BB5\u56FE\u6807\u7684\u53EF\u89C1\u6027\u3002",
  "Manage Snippets": "\u7BA1\u7406\u4EE3\u7801\u7247\u6BB5",
  "Scan Snippets": "\u626B\u63CF\u4EE3\u7801\u7247\u6BB5",
  "Scan and refresh CSS snippet list": "\u626B\u63CF\u5E76\u5237\u65B0 CSS \u4EE3\u7801\u7247\u6BB5\u5217\u8868",
  "Glass menu effect": "\u6BDB\u73BB\u7483\u83DC\u5355\u6548\u679C",
  "Choose to change the background from the secondary background color of your theme to a glass background.": "\u9009\u62E9\u5C06\u80CC\u666F\u4ECE\u4E3B\u9898\u7684\u6B21\u8981\u80CC\u666F\u989C\u8272\u66F4\u6539\u4E3A\u6BDB\u73BB\u7483\u80CC\u666F\u3002",
  "Auto open new snippet": "\u81EA\u52A8\u6253\u5F00\u65B0\u7247\u6BB5",
  "Choose whether or not to open CSS snippet files immeditaley after creating them. It will open in your default app.": "\u9009\u62E9\u5728\u521B\u5EFA CSS \u7247\u6BB5\u6587\u4EF6\u540E\u662F\u5426\u7ACB\u5373\u6253\u5F00\u5B83\u4EEC\u3002\u5B83\u5C06\u5728\u60A8\u7684\u9ED8\u8BA4\u5E94\u7528\u7A0B\u5E8F\u4E2D\u6253\u5F00\u3002",
  "Set new snippet status": "\u8BBE\u7F6E\u65B0\u7247\u6BB5\u72B6\u6001",
  "Choose whether or not to have newly created CSS snippet files toggled on automatically upon creation.": "\u9009\u62E9\u5728\u521B\u5EFA\u65F6\u662F\u5426\u81EA\u52A8\u542F\u7528\u65B0\u521B\u5EFA\u7684 CSS \u7247\u6BB5\u6587\u4EF6\u3002",
  "CSS snippet template": "CSS \u7247\u6BB5\u6A21\u677F",
  "Set default CSS styling as a template for new CSS files you choose to create.": "\u8BBE\u7F6E\u9ED8\u8BA4 CSS \u6837\u5F0F\u4F5C\u4E3A\u60A8\u9009\u62E9\u521B\u5EFA\u7684\u65B0 CSS \u6587\u4EF6\u7684\u6A21\u677F\u3002",
  "If you like this Plugin and are considering donating to support continued development, use the buttons below!": "\u5982\u679C\u60A8\u559C\u6B22\u8FD9\u4E2A\u63D2\u4EF6\u5E76\u8003\u8651\u6350\u8D60\u4EE5\u652F\u6301\u6301\u7EED\u5F00\u53D1\uFF0C\u8BF7\u4F7F\u7528\u4E0B\u9762\u7684\u6309\u94AE\uFF01",
  "No CSS snippets found.": "\u672A\u627E\u5230 CSS \u7247\u6BB5\u3002",
  "Buy me a coffee": "\u8BF7\u6211\u559D\u676F\u5496\u5561",
  "Created by ": "\u5F00\u53D1\u8005\uFF1A",
  "Open snippet": "\u6253\u5F00\u4EE3\u7801\u7247\u6BB5",
  "Actions": "\u64CD\u4F5C",
  "Reload snippets": "\u91CD\u8F7D\u4EE3\u7801\u7247\u6BB5",
  "Snippets reloaded": "\u4EE3\u7801\u7247\u6BB5\u5DF2\u91CD\u8F7D",
  "Open snippets folder": "\u6253\u5F00\u4EE3\u7801\u7247\u6BB5\u6587\u4EF6\u5939",
  "Create a CSS Snippet": "\u521B\u5EFA CSS \u4EE3\u7801\u7247\u6BB5",
  "CSS Snippet Title": "CSS \u4EE3\u7801\u7247\u6BB5\u6807\u9898",
  "Write the title for this CSS snippet file.": "\u4E3A\u8BE5 CSS \u7247\u6BB5\u6587\u4EF6\u7F16\u5199\u6807\u9898\u3002",
  "CSS Snippet Styles": "CSS \u4EE3\u7801\u7247\u6BB5\u6837\u5F0F",
  "Add in styling for this CSS snippet file.": "\u4E3A\u8BE5 CSS \u7247\u6BB5\u6587\u4EF6\u6DFB\u52A0\u6837\u5F0F\u3002",
  '"{fileName}.css" has been created!': '"{fileName}.css" \u5DF2\u521B\u5EFA\uFF01',
  '"{fileName}.css" already exists.': '"{fileName}.css" \u5DF2\u5B58\u5728\u3002',
  "Missing name for file": "\u6587\u4EF6\u540D\u7F3A\u5931",
  "Create Snippet": "\u521B\u5EFA\u7247\u6BB5",
  // MySideBar
  "My SideBar": "\u6211\u7684\u4FA7\u8FB9\u680F",
  "Left Sidebar": "\u5DE6\u4FA7\u8FB9\u680F",
  "Right Sidebar": "\u53F3\u4FA7\u8FB9\u680F",
  "Auto Hide": "\u81EA\u52A8\u9690\u85CF",
  "Coming Soon": "\u656C\u8BF7\u671F\u5F85",
  "Settings for Left Sidebar control will be here.": "\u5DE6\u4FA7\u8FB9\u680F\u7684\u76F8\u5173\u8BBE\u7F6E\u5C06\u5728\u6B64\u5904\u663E\u793A\u3002",
  "Settings for Right Sidebar control will be here.": "\u53F3\u4FA7\u8FB9\u680F\u7684\u76F8\u5173\u8BBE\u7F6E\u5C06\u5728\u6B64\u5904\u663E\u793A\u3002",
  "Left sidebar hover": "\u5DE6\u4FA7\u8FB9\u680F\u60AC\u505C",
  "Enables the expansion and collapsing of the left sidebar on hover.": "\u5F00\u542F\u60AC\u505C\u65F6\u81EA\u52A8\u5C55\u5F00/\u6298\u53E0\u5DE6\u4FA7\u8FB9\u680F\u3002",
  "Right sidebar hover": "\u53F3\u4FA7\u8FB9\u680F\u60AC\u505C",
  "Enables the expansion and collapsing of the right sidebar on hover. Only collapses the right panel unless you have a right ribbon.": "\u5F00\u542F\u60AC\u505C\u65F6\u81EA\u52A8\u5C55\u5F00/\u6298\u53E0\u53F3\u4FA7\u8FB9\u680F\u3002\u4EC5\u5728\u5177\u5907\u53F3\u4FA7 Ribbbon \u65F6\u6298\u53E0\u53F3\u4FA7\u9762\u677F\u3002",
  "Sync left and right": "\u5DE6\u53F3\u540C\u6B65",
  "If enabled, hovering over the right sidebar will also expand the left sidebar at the same time, and vice versa. (Left and Right sidebar must both be enabled above)": "\u5982\u679C\u542F\u7528\uFF0C\u60AC\u505C\u53F3\u4FA7\u8FB9\u680F\u4E5F\u4F1A\u540C\u65F6\u5C55\u5F00\u5DE6\u4FA7\u8FB9\u680F\uFF0C\u53CD\u4E4B\u4EA6\u7136\u3002\uFF08\u9700\u540C\u65F6\u542F\u7528\u5DE6\u53F3\u4FA7\u8FB9\u680F\u60AC\u505C\uFF09",
  "Overlay mode": "\u8986\u76D6\u6A21\u5F0F",
  "When enabled, sidebars will slide over the main content without affecting the layout. When disabled, sidebars will expand by pushing content.": "\u542F\u7528\u65F6\uFF0C\u4FA7\u8FB9\u680F\u5C06\u8986\u76D6\u5728\u4E3B\u5185\u5BB9\u4E4B\u4E0A\u800C\u4E0D\u5F71\u54CD\u5E03\u5C40\u3002\u7981\u7528\u65F6\uFF0C\u4FA7\u8FB9\u680F\u5C55\u5F00\u4F1A\u6324\u538B\u5185\u5BB9\u3002",
  "Behavior": "\u884C\u4E3A",
  "Left sidebar pixel trigger": "\u5DE6\u4FA7\u89E6\u53D1\u50CF\u7D20",
  "Specify the number of pixels from the left edge of the editor that will trigger the left sidebar to open on hover (must be greater than 0)": "\u6307\u5B9A\u8DDD\u79BB\u7F16\u8F91\u5668\u5DE6\u8FB9\u7F18\u591A\u5C11\u50CF\u7D20\u65F6\u89E6\u53D1\u5DE6\u4FA7\u8FB9\u680F\u5C55\u5F00\uFF08\u5FC5\u987B\u5927\u4E8E0\uFF09",
  "Right sidebar pixel trigger": "\u53F3\u4FA7\u89E6\u53D1\u50CF\u7D20",
  "Specify the number of pixels from the right edge of the editor that will trigger the right sidebar to open on hover (must be greater than 0)": "\u6307\u5B9A\u8DDD\u79BB\u7F16\u8F91\u5668\u53F3\u8FB9\u7F18\u591A\u5C11\u50CF\u7D20\u65F6\u89E6\u53D1\u53F3\u4FA7\u8FB9\u680F\u5C55\u5F00\uFF08\u5FC5\u987B\u5927\u4E8E0\uFF09",
  "Timing": "\u65F6\u673A",
  "Sidebar collapse delay": "\u4FA7\u8FB9\u680F\u6298\u53E0\u5EF6\u8FDF",
  "The delay in milliseconds before the sidebar collapses after the mouse has left. Enter '0' to disable delay.": "\u9F20\u6807\u79BB\u5F00\u540E\u4FA7\u8FB9\u680F\u6298\u53E0\u524D\u7684\u5EF6\u8FDF\uFF08\u6BEB\u79D2\uFF09\u3002\u8F93\u5165 '0' \u7981\u7528\u5EF6\u8FDF\u3002",
  "Sidebar expand delay": "\u4FA7\u8FB9\u680F\u5C55\u5F00\u5EF6\u8FDF",
  "The delay in milliseconds before the sidebar expands after hovering. Default is 200ms.": "\u60AC\u505C\u540E\u4FA7\u8FB9\u680F\u5C55\u5F00\u524D\u7684\u5EF6\u8FDF\uFF08\u6BEB\u79D2\uFF09\u3002\u9ED8\u8BA4\u4E3A 200ms\u3002",
  "Expand/collapse animation speed": "\u5C55\u5F00/\u6298\u53E0\u52A8\u753B\u901F\u5EA6",
  "The speed of the sidebar expand/collapse animation in milliseconds.": "\u4FA7\u8FB9\u680F\u5C55\u5F00/\u6298\u53E0\u52A8\u753B\u7684\u901F\u5EA6\uFF08\u6BEB\u79D2\uFF09\u3002",
  "Appearance": "\u5916\u89C2",
  "Left sidebar maximum width": "\u5DE6\u4FA7\u8FB9\u680F\u6700\u5927\u5BBD\u5EA6",
  "Specify the maximum width in pixels for the left sidebar when expanded": "\u6307\u5B9A\u5DE6\u4FA7\u8FB9\u680F\u5C55\u5F00\u65F6\u7684\u6700\u5927\u5BBD\u5EA6\uFF08\u50CF\u7D20\uFF09",
  "Right sidebar maximum width": "\u53F3\u4FA7\u8FB9\u680F\u6700\u5927\u5BBD\u5EA6",
  "Specify the maximum width in pixels for the right sidebar when expanded": "\u6307\u5B9A\u53F3\u4FA7\u8FB9\u680F\u5C55\u5F00\u65F6\u7684\u6700\u5927\u5BBD\u5EA6\uFF08\u50CF\u7D20\uFF09",
  "Ribbon Buttons": "\u529F\u80FD\u533A\u6309\u94AE",
  "Startup Display Delay": "\u542F\u52A8\u663E\u793A\u5EF6\u8FDF",
  "Delay in milliseconds before showing ribbon icons on startup. If 'My Plugins' is enabled, this acts as a buffer time added to the max plugin load delay.": "\u542F\u52A8\u65F6\u663E\u793A\u529F\u80FD\u533A\u56FE\u6807\u524D\u7684\u5EF6\u8FDF\uFF08\u6BEB\u79D2\uFF09\u3002\u5982\u679C\u542F\u7528\u4E86 '\u6211\u7684\u63D2\u4EF6'\uFF0C\u6B64\u65F6\u95F4\u5C06\u4F5C\u4E3A\u7F13\u51B2\u65F6\u95F4\u6DFB\u52A0\u5230\u6700\u5927\u63D2\u4EF6\u52A0\u8F7D\u5EF6\u8FDF\u4E4B\u540E\u3002",
  "Sidebar Tabs": "\u4FA7\u8FB9\u680F\u6807\u7B7E\u9875",
  "Manage placement of sidebar tabs (like File Explorer, Search).": "\u7BA1\u7406\u4FA7\u8FB9\u680F\u6807\u7B7E\u9875\uFF08\u5982\u6587\u4EF6\u8D44\u6E90\u7BA1\u7406\u5668\u3001\u641C\u7D22\uFF09\u7684\u653E\u7F6E\u4F4D\u7F6E\u3002",
  "Scan Current Layout": "\u626B\u63CF\u5F53\u524D\u5E03\u5C40",
  "Scan and apply": "\u626B\u63CF\u5E76\u4FDD\u5B58\u5F53\u524D\u4FA7\u8FB9\u680F\u5E03\u5C40",
  "Scan": "\u626B\u63CF",
  "Hidden": "\u9690\u85CF",
  "Default": "\u9ED8\u8BA4",
  "Move to Left Sidebar": "\u79FB\u52A8\u5230\u5DE6\u4FA7\u8FB9\u680F",
  "Move to Right Sidebar": "\u79FB\u52A8\u5230\u53F3\u4FA7\u8FB9\u680F",
  "Hide Tab": "\u9690\u85CF\u6807\u7B7E\u9875",
  "Show Tab": "\u663E\u793A\u6807\u7B7E\u9875",
  "Unknown Tab": "\u672A\u77E5\u6807\u7B7E\u9875",
  // Contextual Groups
  "Contextual Groups": "\u4E0A\u4E0B\u6587\u7F16\u7EC4",
  "Contextual Groups Description": "\u5C06\u4ECE\u5C5E\u89C6\u56FE\uFF08Slave\uFF09\u7ED1\u5B9A\u5230\u4E3B\u89C6\u56FE\uFF08Master\uFF09\u3002\u5F53\u60A8\u6FC0\u6D3B\u4E3B\u89C6\u56FE\u65F6\uFF0C\u4ECE\u5C5E\u89C6\u56FE\u5C06\u4F5C\u4E3A\u5206\u5C4F\u663E\u793A\u5728\u5E95\u90E8\u3002\u4E3B\u89C6\u56FE\u5C06\u663E\u793A\u7EC4\u5408\u7684\u540D\u79F0\u548C\u56FE\u6807\u3002",
  "Add New Group": "\u6DFB\u52A0\u65B0\u7F16\u7EC4",
  "Master View ID": "\u4E3B\u89C6\u56FE ID (\u4F8B\u5982 file-explorer)",
  "Slave View ID": "\u4ECE\u5C5E\u89C6\u56FE ID (\u4F8B\u5982 outline)",
  "Group Name": "\u7F16\u7EC4\u540D\u79F0 (\u53EF\u9009)",
  "Group Icon": "\u7F16\u7EC4\u56FE\u6807 (Lucide \u56FE\u6807\u540D)",
  "Add Binding": "\u6DFB\u52A0\u7ED1\u5B9A",
  "Delete": "\u5220\u9664",
  "Error: Same Side": "\u9519\u8BEF\uFF1A\u4E3B\u89C6\u56FE\u548C\u4ECE\u5C5E\u89C6\u56FE\u5FC5\u987B\u4F4D\u4E8E\u540C\u4E00\u4FA7\u8FB9\u680F\u3002",
  "Error: Invalid ID": "\u9519\u8BEF\uFF1A\u65E0\u6548\u7684\u89C6\u56FE ID \u6216\u8BBE\u7F6E\u4E2D\u672A\u627E\u5230\u8BE5\u89C6\u56FE\u3002",
  "Binding Removed": "\u7ED1\u5B9A\u5DF2\u79FB\u9664\uFF0C\u56E0\u4E3A\u5176\u4E2D\u4E00\u4E2A\u89C6\u56FE\u66F4\u6539\u4E86\u4FA7\u8FB9\u680F\u4F4D\u7F6E\u3002",
  // Group Modal & New UI
  "Create a new contextual group binding": "\u521B\u5EFA\u4E00\u4E2A\u65B0\u7684\u4E0A\u4E0B\u6587\u7F16\u7EC4\u7ED1\u5B9A",
  "The view ID of the main tab (will be replaced by the group tab)": "\u4E3B\u89C6\u56FE ID\uFF08\u5C06\u88AB\u7F16\u7EC4\u6807\u7B7E\u66FF\u6362\uFF09",
  "The view ID of the split tab (hidden until group is active)": "\u4ECE\u5C5E\u89C6\u56FE ID\uFF08\u5728\u7F16\u7EC4\u6FC0\u6D3B\u524D\u9690\u85CF\uFF09",
  "Name to display on the tab": "\u6807\u7B7E\u9875\u663E\u793A\u7684\u540D\u79F0",
  "SVG Code or Lucide Icon Name": "SVG \u4EE3\u7801\u6216 Lucide \u56FE\u6807\u540D\u79F0",
  "Add Group": "\u6DFB\u52A0\u7F16\u7EC4",
  "Unbind": "\u89E3\u9664\u7F16\u7EC4",
  "Error: Master ID already bound": "\u9519\u8BEF\uFF1A\u8BE5\u4E3B\u89C6\u56FE ID \u5DF2\u5728\u53E6\u4E00\u4E2A\u7F16\u7EC4\u4E2D\u7ED1\u5B9A\u3002"
};

// src/i18n/helpers.ts
function interfaceLanguage() {
  var _a, _b;
  try {
    const api = obsidian;
    const language = (_a = api.getLanguage) == null ? void 0 : _a.call(api);
    if (language)
      return language;
  } catch (e) {
  }
  try {
    return ((_b = globalThis.localStorage) == null ? void 0 : _b.getItem("language")) || "";
  } catch (e) {
    return "";
  }
}
function t(str) {
  var _a, _b;
  const key = str;
  const language = interfaceLanguage() || ((_b = (_a = obsidian.moment) == null ? void 0 : _a.locale) == null ? void 0 : _b.call(_a)) || "en";
  const locale = /^zh(?:[-_]|$)/i.test(language) ? zh_default : en_default;
  return locale[key] || en_default[key] || str;
}

// src/utils/settings/lifecycle.ts
function message(kind) {
  const zh = /^zh(?:[-_]|$)/i.test(interfaceLanguage());
  if (kind === "apply")
    return zh ? "\u5E94\u7528\u8BBE\u7F6E\u65F6\u51FA\u9519\uFF0C\u8BF7\u68C0\u67E5\u5F53\u524D\u529F\u80FD\u72B6\u6001\u3002" : "Could not apply settings. Check the feature state.";
  if (kind === "retry")
    return zh ? "\u8BBE\u7F6E\u91CD\u8BD5\u4FDD\u5B58\u5931\u8D25\uFF0C\u4FEE\u6539\u5C1A\u672A\u5199\u5165\u3002" : "Settings are still unsaved after retrying.";
  return zh ? "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25\u3002\u4E0B\u6B21\u4FEE\u6539\u6216\u5173\u95ED\u8BBE\u7F6E\u65F6\u5C06\u91CD\u8BD5\u3002" : "Settings could not be saved. Will retry on edit or close.";
}
function reportApplyError(error) {
  if (!(error instanceof SaveError))
    new import_obsidian.Notice(message("apply"));
}
function handleChange(action) {
  try {
    void Promise.resolve(action()).catch(reportApplyError);
  } catch (error) {
    reportApplyError(error);
  }
}
function settingsWriter(owner, snapshot, persist, clone) {
  return new SaveQueue(
    snapshot,
    persist,
    (retry) => {
      new import_obsidian.Notice(owner.manifest.name + " \xB7 " + message(retry ? "retry" : "save"));
    },
    clone
  );
}
function watchExit(owner, queue) {
  owner.registerEvent(
    owner.app.workspace.on("quit", (tasks) => {
      if (!queue.hasPendingChanges())
        return;
      tasks.addPromise(queue.flush().catch(reportApplyError));
    })
  );
}
function observe(action) {
  return (...args) => action(...args).catch(reportApplyError);
}

// src/main.ts
var import_obsidian23 = require("obsidian");

// src/files/types.ts
var RECENT_VIEW = "recent-files";
function recentEnabled(files) {
  const recent = files.recentFiles;
  return files.enabled && recent.enabled && (recent.trackOpened || recent.trackEdited);
}
function createDefaultFilesSettings() {
  return {
    enabled: true,
    hideFolders: {
      enabled: true,
      areFoldersHidden: true,
      matchCaseInsensitive: true,
      addHiddenFoldersToObsidianIgnoreList: false,
      hideBottomStatusBarIndicatorText: false,
      enableCompatQuickExplorer: false,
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
function normalizeFilesSettings(input) {
  var _a;
  const files = createDefaultFilesSettings();
  if (typeof (input == null ? void 0 : input.enabled) === "boolean")
    files.enabled = input.enabled;
  for (const key of ["hideFolders", "recentFiles"]) {
    const target = files[key];
    const saved = { ...input == null ? void 0 : input[key] };
    for (const [name, fallback] of Object.entries(target)) {
      const value = saved[name];
      if (Array.isArray(fallback) && Array.isArray(value)) {
        Object.assign(target, { [name]: value.filter((v) => typeof v === "string") });
      } else if (typeof fallback === "boolean" && typeof value === "boolean") {
        Object.assign(target, { [name]: value });
      }
    }
  }
  const limit = (_a = input == null ? void 0 : input.recentFiles) == null ? void 0 : _a.maxLength;
  if (typeof limit === "number" && Number.isSafeInteger(limit) && limit > 0)
    files.recentFiles.maxLength = limit;
  return files;
}

// src/settings.ts
var LoadingMethod = /* @__PURE__ */ ((LoadingMethod2) => {
  LoadingMethod2["disabled"] = "disabled";
  LoadingMethod2["instant"] = "instant";
  LoadingMethod2["short"] = "short";
  LoadingMethod2["long"] = "long";
  return LoadingMethod2;
})(LoadingMethod || {});
function isLoadingMethod(value) {
  return Object.values(LoadingMethod).includes(value);
}
function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function recordOrEmpty(value) {
  return isRecord(value) ? value : {};
}
function numberOrDefault(value, fallback, min) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed))
    return fallback;
  if (min !== void 0 && parsed < min)
    return fallback;
  return parsed;
}
function normalizeSplitRatio(binding) {
  if (binding.splitRatio === void 0)
    return;
  binding.splitRatio = Math.round(binding.splitRatio);
  if (binding.splitRatio < 10)
    binding.splitRatio = 10;
  if (binding.splitRatio > 90)
    binding.splitRatio = 90;
}
function normalizeBinding(input) {
  if (!isRecord(input))
    return null;
  if (typeof input.masterId !== "string" || typeof input.slaveId !== "string")
    return null;
  if (!input.masterId || !input.slaveId)
    return null;
  const binding = {
    masterId: input.masterId,
    slaveId: input.slaveId
  };
  if (typeof input.groupSvg === "string")
    binding.groupSvg = input.groupSvg;
  if (typeof input.groupName === "string")
    binding.groupName = input.groupName;
  const splitRatio = Number(input.splitRatio);
  if (Number.isFinite(splitRatio)) {
    binding.splitRatio = splitRatio;
    normalizeSplitRatio(binding);
  }
  return binding;
}
function normalizePluginSettings(input) {
  if (!isRecord(input))
    return null;
  return isLoadingMethod(input.startupType) ? { startupType: input.startupType } : null;
}
function createDefaultDeviceSettings() {
  return {
    shortDelaySeconds: 5,
    longDelaySeconds: 15,
    delayBetweenPlugins: 40,
    defaultStartupType: null,
    showDescriptions: true,
    enableDependencies: false,
    plugins: {}
  };
}
function createDefaultPluginsSettings() {
  return {
    enabled: true,
    dualConfigs: false,
    showConsoleLog: false,
    desktop: createDefaultDeviceSettings()
  };
}
function createDefaultStatusBarSettings() {
  return {
    enabled: true,
    status: {},
    version: "0.0.1"
  };
}
function createDefaultSnippetsSettings() {
  return {
    aestheticStyle: false,
    snippetViewPosition: "left",
    openSnippetFile: true,
    stylingTemplate: "",
    snippetEnabledStatus: false,
    showStatusBarIcon: true,
    enabled: true
  };
}
function createDefaultSideBarSettings() {
  return {
    enabled: true,
    autoHide: {
      enabled: true,
      leftSidebar: true,
      rightSidebar: true,
      syncLeftRight: true,
      enforceSameDelay: true,
      sidebarDelay: 500,
      sidebarExpandDelay: 200,
      leftSideBarPixelTrigger: 40,
      rightSideBarPixelTrigger: 40,
      overlayMode: false,
      expandCollapseSpeed: 300,
      leftSidebarMaxWidth: 350,
      rightSidebarMaxWidth: 350
    },
    ribbon: {
      enabled: true,
      ribbonDisplayDelay: 1e3,
      elements: {}
    },
    tabs: {
      enabled: true,
      elements: {},
      bindings: []
    }
  };
}
function createDefaultSettings() {
  return {
    myPlugins: createDefaultPluginsSettings(),
    myFiles: createDefaultFilesSettings(),
    mySideBar: createDefaultSideBarSettings(),
    myStatusBar: createDefaultStatusBarSettings(),
    mySnippets: createDefaultSnippetsSettings()
  };
}
var DEFAULT_MY_FILES_SETTINGS = createDefaultFilesSettings();
var DEFAULT_DEVICE_SETTINGS = createDefaultDeviceSettings();
var DEFAULT_MY_PLUGINS_SETTINGS = createDefaultPluginsSettings();
var DEFAULT_STATUS_BAR_SETTINGS = createDefaultStatusBarSettings();
var DEFAULT_MY_SNIPPETS_SETTINGS = createDefaultSnippetsSettings();
var DEFAULT_MY_SIDEBAR_SETTINGS = createDefaultSideBarSettings();
var DEFAULT_SETTINGS = createDefaultSettings();
function migrateSettingsData(data) {
  if (!data || typeof data !== "object")
    return data;
  if (data.myStatusBar) {
    delete data.myStatusBar.presets;
    delete data.myStatusBar.activePreset;
    delete data.myStatusBar.activeFullscreenPreset;
    delete data.myStatusBar.separateFullscreenPreset;
    delete data.myStatusBar.presetsOrder;
  }
  delete data.statusBar;
  delete data.statusBarOrganizer;
  return data;
}
function normalizeDeviceSettings(input) {
  const defaults = createDefaultDeviceSettings();
  const source = isRecord(input) ? input : {};
  const settings = Object.assign(defaults, source);
  settings.shortDelaySeconds = numberOrDefault(settings.shortDelaySeconds, defaults.shortDelaySeconds, 0);
  settings.longDelaySeconds = numberOrDefault(settings.longDelaySeconds, defaults.longDelaySeconds, 0);
  settings.delayBetweenPlugins = numberOrDefault(settings.delayBetweenPlugins, defaults.delayBetweenPlugins, 0);
  settings.defaultStartupType = isLoadingMethod(settings.defaultStartupType) ? settings.defaultStartupType : null;
  settings.plugins = {};
  Object.entries(recordOrEmpty(source.plugins)).forEach(([pluginId, value]) => {
    const pluginSettings = normalizePluginSettings(value);
    if (pluginSettings)
      settings.plugins[pluginId] = pluginSettings;
  });
  return settings;
}
function normalizeSettings(loadedData) {
  const data = isRecord(loadedData) ? migrateSettingsData(deepClone(loadedData)) : {};
  const settings = createDefaultSettings();
  const myPlugins = recordOrEmpty(data.myPlugins);
  const myStatusBar = recordOrEmpty(data.myStatusBar);
  const mySnippets = recordOrEmpty(data.mySnippets);
  const mySideBar = recordOrEmpty(data.mySideBar);
  settings.myFiles = normalizeFilesSettings(data.myFiles);
  settings.myPlugins = Object.assign(settings.myPlugins, myPlugins);
  settings.myPlugins.desktop = normalizeDeviceSettings(myPlugins.desktop);
  if (isRecord(myPlugins.mobile)) {
    settings.myPlugins.mobile = normalizeDeviceSettings(myPlugins.mobile);
  } else {
    delete settings.myPlugins.mobile;
  }
  settings.myStatusBar = Object.assign(settings.myStatusBar, myStatusBar);
  settings.myStatusBar.status = Object.assign({}, recordOrEmpty(myStatusBar.status));
  settings.mySnippets = Object.assign(settings.mySnippets, mySnippets);
  settings.mySideBar = Object.assign(settings.mySideBar, mySideBar);
  const autoHide = recordOrEmpty(mySideBar.autoHide);
  const ribbon = recordOrEmpty(mySideBar.ribbon);
  const tabs = recordOrEmpty(mySideBar.tabs);
  settings.mySideBar.autoHide = Object.assign(createDefaultSideBarSettings().autoHide, autoHide);
  settings.mySideBar.ribbon = Object.assign(createDefaultSideBarSettings().ribbon, ribbon);
  settings.mySideBar.ribbon.elements = Object.assign({}, recordOrEmpty(ribbon.elements));
  settings.mySideBar.tabs = Object.assign(createDefaultSideBarSettings().tabs, tabs);
  settings.mySideBar.tabs.elements = Object.assign({}, recordOrEmpty(tabs.elements));
  settings.mySideBar.tabs.bindings = Array.isArray(tabs.bindings) ? tabs.bindings.map(normalizeBinding).filter((binding) => binding !== null) : [];
  return settings;
}

// src/files/features/hide-folders/manager.ts
var import_obsidian2 = require("obsidian");

// src/files/features/hide-folders/compat.ts
function getFolderNameWithoutPrefix(folderName) {
  if (folderName.toLowerCase().startsWith("endswith::")) {
    return folderName.substring("endsWith::".length).trim();
  } else if (folderName.toLowerCase().startsWith("startswith::")) {
    return folderName.substring("startsWith::".length).trim();
  } else {
    return folderName;
  }
}
var CompatQuickExplorer = {
  getAdditionalDocumentSelectorStringForFolder: function(folderName, pluginSettings) {
    if (folderName.toLowerCase().startsWith("endswith::")) {
      return `.is-qe-folder[data-file-path$="${getFolderNameWithoutPrefix(folderName)}"${pluginSettings.matchCaseInsensitive ? " i" : ""}]`;
    } else if (folderName.toLowerCase().startsWith("startswith::")) {
      return `.is-qe-folder[data-file-path^="${getFolderNameWithoutPrefix(folderName)}"${pluginSettings.matchCaseInsensitive ? " i" : ""}], .is-qe-folder[data-file-path*="/${getFolderNameWithoutPrefix(folderName)}"${pluginSettings.matchCaseInsensitive ? " i" : ""}]`;
    } else {
      return `.is-qe-folder[data-file-path$="/${folderName.trim()}"${pluginSettings.matchCaseInsensitive ? " i" : ""}], .is-qe-folder[data-file-path="${folderName.trim()}"${pluginSettings.matchCaseInsensitive ? " i" : ""}]`;
    }
  },
  shouldMutationRecordTriggerFolderReProcessing: (record2) => {
    var _a, _b;
    for (const addedNode of record2.addedNodes) {
      if (!addedNode.tagName)
        continue;
      if (addedNode.classList.contains("qe-popup-menu")) {
        const firstQePopUpMenu = document.getElementsByClassName("qe-popup-menu")[0];
        if (!firstQePopUpMenu)
          return true;
        firstQePopUpMenu.style.top = "";
        firstQePopUpMenu.style.bottom = "1.7rem";
        return true;
      }
    }
    if ((_b = (_a = record2.target) == null ? void 0 : _a.parentElement) == null ? void 0 : _b.classList.contains("is-qe-folder")) {
      return true;
    }
    return false;
  }
};

// src/utils/lifecycle.ts
var LifecycleScope = class {
  constructor() {
    this.cleanups = [];
    this.disposed = false;
    this.generation = 0;
  }
  get isDisposed() {
    return this.disposed;
  }
  reset() {
    this.dispose();
    this.cleanups = [];
    this.disposed = false;
    this.generation++;
  }
  token() {
    return this.generation;
  }
  isCurrent(token) {
    return !this.disposed && token === this.generation;
  }
  add(cleanup) {
    if (this.disposed) {
      cleanup();
      return;
    }
    this.cleanups.push(cleanup);
  }
  setTimer(callback, delay) {
    if (this.disposed)
      return null;
    let timer = window.setTimeout(() => {
      timer = null;
      if (!this.disposed)
        callback();
    }, delay);
    this.add(() => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    });
    return timer;
  }
  observe(observer, target, options) {
    if (this.disposed)
      return;
    observer.observe(target, options);
    this.add(() => observer.disconnect());
  }
  event(owner, ref) {
    this.add(() => owner.offref(ref));
  }
  dom(target, type, listener, options) {
    if (this.disposed)
      return;
    target.addEventListener(type, listener, options);
    this.add(() => target.removeEventListener(type, listener, options));
  }
  dispose() {
    if (this.disposed)
      return;
    this.disposed = true;
    const cleanups = this.cleanups.splice(0).reverse();
    cleanups.forEach((cleanup) => {
      try {
        cleanup();
      } catch (e) {
        console.error("Assistant: lifecycle cleanup failed", e);
      }
    });
  }
};

// src/files/features/hide-folders/manager.ts
var HIDDEN_FOLDER_CLASS = "obsidian-hide-folders--hidden";
function escapeCssAttributeValue(value) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "\\D ").replace(/\n/g, "\\A ").replace(/\f/g, "\\C ");
}
var HideFoldersFeature = class {
  constructor(app, plugin) {
    this.ribbonIconButton = null;
    this.statusBarItem = null;
    this.mutationObserver = null;
    this.layoutChangeRef = null;
    this.renameEventRef = null;
    this.scope = new LifecycleScope();
    this.folderStyleSnapshots = /* @__PURE__ */ new Map();
    this.isLoaded = false;
    this.processFolders = (0, import_obsidian2.debounce)(async (recheckPreviouslyHiddenFolders) => {
      if (!this.isLoaded || !this.settings.enabled)
        return;
      if (recheckPreviouslyHiddenFolders) {
        this.restoreProcessedFolders();
      }
      if (this.settings.attachmentFolderNames.length === 0)
        return;
      this.settings.attachmentFolderNames.forEach((folderName) => {
        var _a, _b;
        if (getFolderNameWithoutPrefix(folderName) === "")
          return;
        const selectorString = [
          this.getQuerySelectorStringForFolderName(folderName),
          this.settings.enableCompatQuickExplorer ? (_b = (_a = CompatQuickExplorer).getAdditionalDocumentSelectorStringForFolder) == null ? void 0 : _b.call(_a, folderName, this.settings) : null
        ].filter((o) => o != null).join(", ");
        if (!selectorString)
          return;
        try {
          const folderElements = document.querySelectorAll(selectorString);
          folderElements.forEach((folder) => {
            if (!folder) {
              return;
            }
            if (this.settings.areFoldersHidden) {
              this.rememberFolderStyles(folder);
              folder.addClass(HIDDEN_FOLDER_CLASS);
              folder.style.height = "0";
              folder.style.display = "none";
              folder.style.overflow = "hidden";
            } else if (this.folderStyleSnapshots.has(folder) || folder.hasClass(HIDDEN_FOLDER_CLASS)) {
              this.restoreFolder(folder);
            }
          });
        } catch (e) {
          console.error(`Failed to process folder ${folderName}:`, e);
        }
      });
    }, 100, false);
    this.app = app;
    this.plugin = plugin;
  }
  get settings() {
    return this.plugin.settings.myFiles.hideFolders;
  }
  getQuerySelectorStringForFolderName(folderName) {
    const rawFolderName = folderName.trim();
    const folderNameWithoutPrefix = getFolderNameWithoutPrefix(folderName);
    const escapedRawFolderName = escapeCssAttributeValue(rawFolderName);
    const escapedFolderNameWithoutPrefix = escapeCssAttributeValue(folderNameWithoutPrefix);
    if (folderName.toLowerCase().startsWith("endswith::")) {
      return `*:has(> [data-path$="${escapedFolderNameWithoutPrefix}"${this.settings.matchCaseInsensitive ? " i" : ""}])`;
    } else if (folderName.toLowerCase().startsWith("startswith::")) {
      return `*:has(> .nav-folder-title[data-path^="${escapedFolderNameWithoutPrefix}"${this.settings.matchCaseInsensitive ? " i" : ""}]), *:has(> .nav-folder-title[data-path*="/${escapedFolderNameWithoutPrefix}"${this.settings.matchCaseInsensitive ? " i" : ""}])`;
    } else {
      return `*:has(> [data-path$="/${escapedRawFolderName}"${this.settings.matchCaseInsensitive ? " i" : ""}]), *:has(> [data-path="${escapedRawFolderName}"${this.settings.matchCaseInsensitive ? " i" : ""}])`;
    }
  }
  async toggleFunctionality() {
    this.settings.areFoldersHidden = !this.settings.areFoldersHidden;
    if (this.ribbonIconButton) {
      this.ribbonIconButton.ariaLabel = this.settings.areFoldersHidden ? t("Show hidden folders") : t("Hide hidden folders again");
      (0, import_obsidian2.setIcon)(this.ribbonIconButton, this.settings.areFoldersHidden ? "eye" : "eye-off");
    }
    if (this.statusBarItem) {
      this.statusBarItem.setText(this.settings.areFoldersHidden ? t("Configured folders are hidden") : "");
    }
    await this.processFolders();
    await this.plugin.saveSettings();
    await this.updateObsidianIgnoreList();
  }
  updateUI() {
    if (this.ribbonIconButton) {
      this.ribbonIconButton.ariaLabel = this.settings.areFoldersHidden ? t("Show hidden folders") : t("Hide hidden folders again");
      (0, import_obsidian2.setIcon)(this.ribbonIconButton, this.settings.areFoldersHidden ? "eye" : "eye-off");
    }
    if (this.statusBarItem) {
      this.statusBarItem.setText(this.settings.areFoldersHidden ? t("Configured folders are hidden") : "");
    }
  }
  createIgnoreListRegExpForFolderName(rawFolderName) {
    const folderName = this.settings.matchCaseInsensitive ? getFolderNameWithoutPrefix(rawFolderName).split("").map((c) => c.toLowerCase() != c.toUpperCase() ? `[${c.toLowerCase()}${c.toUpperCase()}]` : c).join("") : getFolderNameWithoutPrefix(rawFolderName);
    if (rawFolderName.toLowerCase().startsWith("endswith::")) {
      return `/(${folderName}$)|(${folderName}/)/`;
    } else if (rawFolderName.toLowerCase().startsWith("startswith::")) {
      return `/(^${folderName})|(/${folderName})/`;
    } else {
      return `/${folderName}/`;
    }
  }
  async updateObsidianIgnoreList(processFeatureDisabling) {
    var _a;
    if (!this.settings.addHiddenFoldersToObsidianIgnoreList && !processFeatureDisabling)
      return;
    let ignoreList = (_a = this.app.vault.getConfig("userIgnoreFilters")) != null ? _a : [];
    if (this.settings.areFoldersHidden && !processFeatureDisabling) {
      this.settings.attachmentFolderNames.forEach((folderName) => {
        if (getFolderNameWithoutPrefix(folderName).trim() === "")
          return;
        const regExp = this.createIgnoreListRegExpForFolderName(folderName);
        if (ignoreList.includes(regExp))
          return;
        ignoreList.push(regExp);
      });
    } else {
      const folderNameRegexes = this.settings.attachmentFolderNames.map((folderName) => this.createIgnoreListRegExpForFolderName(folderName));
      ignoreList = ignoreList.filter((s) => !folderNameRegexes.includes(s));
    }
    this.app.vault.setConfig("userIgnoreFilters", ignoreList);
  }
  async removeSpecificFoldersFromObsidianIgnoreList(folderNames) {
    var _a;
    const filtersToRemove = new Set(folderNames.map((folderName) => this.createIgnoreListRegExpForFolderName(folderName)));
    const currentFilters = (_a = this.app.vault.getConfig("userIgnoreFilters")) != null ? _a : [];
    const nextFilters = currentFilters.filter((filter) => !filtersToRemove.has(filter));
    this.app.vault.setConfig("userIgnoreFilters", nextFilters);
    this.app.vault.trigger("config-changed");
  }
  createBottomStatusBarIndicatorTextItem() {
    if (this.statusBarItem)
      return;
    this.statusBarItem = this.plugin.addStatusBarItem();
    this.statusBarItem.setText(this.settings.areFoldersHidden ? t("Configured folders are hidden") : "");
  }
  scheduleProcessFolders(delay, recheckPreviouslyHiddenFolders) {
    this.scope.setTimer(() => {
      if (!this.isLoaded)
        return;
      this.processFolders(recheckPreviouslyHiddenFolders);
    }, delay);
  }
  rememberFolderStyles(folder) {
    if (this.folderStyleSnapshots.has(folder))
      return;
    this.folderStyleSnapshots.set(folder, {
      height: folder.style.height,
      display: folder.style.display,
      overflow: folder.style.overflow
    });
  }
  restoreFolder(folder) {
    var _a, _b, _c;
    const snapshot = this.folderStyleSnapshots.get(folder);
    folder.style.height = (_a = snapshot == null ? void 0 : snapshot.height) != null ? _a : "";
    folder.style.display = (_b = snapshot == null ? void 0 : snapshot.display) != null ? _b : "";
    folder.style.overflow = (_c = snapshot == null ? void 0 : snapshot.overflow) != null ? _c : "";
    folder.removeClass(HIDDEN_FOLDER_CLASS);
    this.folderStyleSnapshots.delete(folder);
  }
  restoreProcessedFolders() {
    Array.from(this.folderStyleSnapshots.keys()).forEach((folder) => this.restoreFolder(folder));
    document.querySelectorAll(`.${HIDDEN_FOLDER_CLASS}`).forEach((folder) => this.restoreFolder(folder));
    this.folderStyleSnapshots.clear();
  }
  async onload() {
    if (this.isLoaded)
      return;
    if (!this.settings.enabled)
      return;
    this.isLoaded = true;
    this.scope.reset();
    console.log(t("Loading Hide Folders"));
    const loadToken = this.scope.token();
    this.ribbonIconButton = this.plugin.addRibbonIcon(
      this.settings.areFoldersHidden ? "eye" : "eye-off",
      this.settings.areFoldersHidden ? t("Show hidden folders") : t("Hide hidden folders again"),
      (evt) => {
        handleChange(() => this.toggleFunctionality());
      }
    );
    if (!this.settings.hideBottomStatusBarIndicatorText) {
      this.createBottomStatusBarIndicatorTextItem();
    } else if (this.statusBarItem) {
      this.statusBarItem.remove();
      this.statusBarItem = null;
    }
    this.mutationObserver = new MutationObserver((mutationRecord) => {
      const feClasses = [
        "nav-folder",
        "nav-files-container"
      ];
      const shouldTriggerProcessFolders = mutationRecord.some((record2) => {
        var _a, _b;
        if (feClasses.some((c) => {
          var _a2, _b2;
          return (_b2 = (_a2 = record2.target) == null ? void 0 : _a2.parentElement) == null ? void 0 : _b2.classList.contains(c);
        }))
          return true;
        if (this.settings.enableCompatQuickExplorer && ((_b = (_a = CompatQuickExplorer).shouldMutationRecordTriggerFolderReProcessing) == null ? void 0 : _b.call(_a, record2)))
          return true;
        return false;
      });
      if (!shouldTriggerProcessFolders)
        return;
      this.processFolders();
    });
    this.scope.add(() => {
      var _a;
      (_a = this.mutationObserver) == null ? void 0 : _a.disconnect();
      this.mutationObserver = null;
    });
    this.observeFileExplorers();
    this.layoutChangeRef = this.app.workspace.on("layout-change", () => {
      this.observeFileExplorers();
      this.processFolders();
    });
    this.scope.event(this.app.workspace, this.layoutChangeRef);
    this.renameEventRef = this.app.vault.on("rename", () => {
      this.scheduleProcessFolders(50);
    });
    this.scope.event(this.app.vault, this.renameEventRef);
    if (this.app.workspace.layoutReady) {
      if (this.settings.areFoldersHidden) {
        this.scheduleProcessFolders(1e3);
      }
    } else {
      this.app.workspace.onLayoutReady(() => {
        if (!this.scope.isCurrent(loadToken))
          return;
        if (!this.isLoaded || !this.settings.areFoldersHidden)
          return;
        this.scheduleProcessFolders(1e3);
      });
    }
  }
  observeFileExplorers() {
    if (!this.settings.enabled)
      return;
    if (!this.mutationObserver)
      return;
    this.mutationObserver.disconnect();
    const fileExplorers = document.querySelectorAll(".nav-files-container");
    if (fileExplorers.length > 0) {
      fileExplorers.forEach((container) => {
        var _a;
        (_a = this.mutationObserver) == null ? void 0 : _a.observe(container, { childList: true, subtree: true });
      });
    }
  }
  onunload() {
    var _a, _b;
    if (!this.isLoaded)
      return;
    console.log(t("Unloading Hide Folders"));
    this.isLoaded = false;
    this.scope.dispose();
    this.renameEventRef = null;
    this.layoutChangeRef = null;
    this.restoreProcessedFolders();
    (_a = this.ribbonIconButton) == null ? void 0 : _a.remove();
    this.ribbonIconButton = null;
    (_b = this.statusBarItem) == null ? void 0 : _b.remove();
    this.statusBarItem = null;
  }
};

// src/files/features/recent-files/manager.ts
var import_obsidian5 = require("obsidian");

// src/files/features/recent-files/filter.ts
function isBookmarked(app, path) {
  var _a, _b;
  const internal = app.internalPlugins;
  const contains = (items) => Array.isArray(items) && items.some((item) => (item == null ? void 0 : item.path) === path || contains(item == null ? void 0 : item.items));
  try {
    return contains((_b = (_a = internal == null ? void 0 : internal.getEnabledPluginById) == null ? void 0 : _a.call(internal, "bookmarks")) == null ? void 0 : _b.items);
  } catch (e) {
    return false;
  }
}
function createFilter(app, settings) {
  const compile = (patterns) => patterns.filter(Boolean).map((pattern) => new RegExp(pattern));
  const paths = compile(settings.omittedPaths);
  const tags = compile(settings.omittedTags);
  return (file) => {
    var _a, _b;
    if (paths.some((re) => re.test(file.path)))
      return false;
    if (tags.length) {
      const raw = (_b = (_a = app.metadataCache.getFileCache(file)) == null ? void 0 : _a.frontmatter) == null ? void 0 : _b.tags;
      const values = Array.isArray(raw) ? raw : [raw];
      if (values.some((value) => typeof value === "string" && tags.some((re) => re.test(value))))
        return false;
    }
    return !settings.omitBookmarks || !isBookmarked(app, file.path);
  };
}

// src/files/features/recent-files/history.ts
function emptyHistory() {
  return { opened: [], edited: [], activeList: "edited" };
}
function parseHistory(text) {
  const data = JSON.parse(text);
  const paths = (list) => Array.isArray(list) && list.every((p) => typeof p === "string" && p.length > 0);
  if (!paths(data == null ? void 0 : data.opened) || !paths(data == null ? void 0 : data.edited) || !["opened", "edited"].includes(data.activeList)) {
    throw new Error("Invalid recent files history");
  }
  return { opened: data.opened, edited: data.edited, activeList: data.activeList };
}
function record(history, list, path, limit) {
  const entries = history[list];
  if (entries[0] === path)
    return false;
  const index = entries.indexOf(path);
  if (index >= 0)
    entries.splice(index, 1);
  entries.unshift(path);
  if (entries.length > limit)
    entries.length = limit;
  return true;
}
function remap(history, oldPath, destination) {
  return transform(history, (path) => {
    if (path !== oldPath && !path.startsWith(oldPath + "/"))
      return path;
    return destination && destination + path.slice(oldPath.length);
  });
}
function transform(history, map, limit = Infinity) {
  let changed = false;
  for (const list of ["opened", "edited"]) {
    const next = /* @__PURE__ */ new Set();
    for (const path of history[list]) {
      const value = map(path);
      if (value)
        next.add(value);
      if (next.size === limit)
        break;
    }
    const paths = Array.from(next);
    if (paths.length !== history[list].length || paths.some((p, i) => p !== history[list][i])) {
      history[list] = paths;
      changed = true;
    }
  }
  return changed;
}

// src/files/features/recent-files/storage.ts
var import_obsidian3 = require("obsidian");
var RecentStore = class {
  constructor(owner) {
    this.owner = owner;
    this.data = emptyHistory();
    this.writable = false;
    this.queue = new SaveQueue(
      () => this.data,
      (data) => this.persist(data),
      () => {
        new import_obsidian3.Notice(t("Could not save recent files. Check the history file."));
      }
    );
    watchExit(owner, this.queue);
  }
  get path() {
    const { app, manifest } = this.owner;
    const dir = manifest.dir || `${app.vault.configDir}/plugins/${manifest.id}`;
    return (0, import_obsidian3.normalizePath)(`${dir}/recent-files.json`);
  }
  async load() {
    const { adapter } = this.owner.app.vault;
    try {
      if (await adapter.exists(this.path))
        this.data = parseHistory(await adapter.read(this.path));
      this.writable = true;
    } catch (e) {
      new import_obsidian3.Notice(t("Cannot read recent-files.json. History will only be kept in memory."));
    }
  }
  async persist(data) {
    const { adapter } = this.owner.app.vault;
    const text = JSON.stringify(data, null, 2) + "\n";
    if (await adapter.exists(this.path)) {
      await adapter.process(this.path, (current) => {
        parseHistory(current);
        return text;
      });
    } else {
      await adapter.write(this.path, text);
    }
  }
  save() {
    if (this.writable && !this.queue.isClosed())
      void this.queue.request(180).catch(() => {
      });
  }
  stop() {
    return this.queue.stop();
  }
};

// src/files/features/recent-files/view.ts
var import_obsidian4 = require("obsidian");
var RecentFilesView = class extends import_obsidian4.ItemView {
  constructor(leaf, recent) {
    super(leaf);
    this.recent = recent;
    this.rows = /* @__PURE__ */ new Map();
    this.icon = "clock";
  }
  getViewType() {
    return RECENT_VIEW;
  }
  getDisplayText() {
    return t("Recent files");
  }
  getIcon() {
    return "clock";
  }
  async onOpen() {
    this.contentEl.addClass("wa-recent");
    this.render();
  }
  async onClose() {
    this.rows.clear();
    this.contentEl.empty();
    this.listEl = void 0;
  }
  onPaneMenu(menu, source) {
    this.addClear(menu, this.recent.list);
    super.onPaneMenu(menu, source);
  }
  addClear(menu, list) {
    menu.addItem((item) => item.setIcon("list-x").setTitle(t("Clear current list")).onClick(() => {
      this.recent.clear(list);
    }));
  }
  render() {
    var _a, _b;
    const { contentEl, recent } = this;
    const list = recent.list;
    const scroll = this.lastList === list ? (_b = (_a = this.listEl) == null ? void 0 : _a.scrollTop) != null ? _b : 0 : 0;
    this.lastList = list;
    this.rows.clear();
    contentEl.empty();
    if (!recent.available)
      return;
    if (recent.settings.trackOpened && recent.settings.trackEdited) {
      const buttons = contentEl.createDiv({ cls: "wa-recent-switch" });
      buttons.setAttribute("role", "group");
      buttons.setAttribute("aria-label", t("Recent files"));
      for (const id of ["opened", "edited"]) {
        const button = buttons.createEl("button", {
          text: t(id === "opened" ? "Recently opened" : "Recently edited")
        });
        button.type = "button";
        button.dataset.list = id;
        button.setAttribute("aria-pressed", String(id === list));
        button.onclick = () => {
          var _a2;
          recent.select(id);
          (_a2 = contentEl.querySelector('[aria-pressed="true"]')) == null ? void 0 : _a2.focus({ preventScroll: true });
        };
      }
    }
    const body = this.listEl = contentEl.createDiv({ cls: "wa-recent-list" });
    for (const path of recent.data[list]) {
      const file = recent.file(path);
      if (file)
        this.renderRow(body, list, file);
    }
    if (!this.rows.size) {
      body.createDiv({ cls: "wa-recent-empty", text: t(list === "opened" ? "No recently opened files" : "No recently edited files") });
    }
    body.scrollTop = scroll;
    this.highlight();
  }
  highlight() {
    var _a;
    const path = (_a = this.app.workspace.getActiveFile()) == null ? void 0 : _a.path;
    this.rows.forEach((el, key) => el.toggleClass("is-active", key === path));
  }
  renderRow(body, list, file) {
    const { path } = file;
    const row = body.createDiv({ cls: "tree-item nav-file wa-recent-row" });
    const title = row.createDiv({ cls: "tree-item-self nav-file-title is-clickable" });
    this.rows.set(path, title);
    const open = (event, tab = false) => handleChange(async () => {
      const target = this.recent.file(path);
      if (!target) {
        this.recent.remove(path, list);
        new import_obsidian4.Notice(t("File no longer exists."));
        return;
      }
      await this.app.workspace.getLeaf(tab ? "tab" : import_obsidian4.Keymap.isModEvent(event)).openFile(target);
    });
    title.tabIndex = 0;
    title.setAttribute("role", "link");
    title.createDiv({ cls: "tree-item-inner nav-file-title-content", text: file.basename });
    if (file.extension && file.extension !== "md")
      title.createDiv({ cls: "nav-file-tag", text: file.extension });
    (0, import_obsidian4.setTooltip)(title, path);
    title.onclick = (event) => {
      if (event.button === 0)
        open(event);
    };
    title.onkeydown = (event) => {
      if (event.key === "Enter")
        open(event);
    };
    title.onmousedown = (event) => {
      if (event.button !== 1)
        return;
      event.preventDefault();
      open(event, true);
    };
    title.onmouseenter = (event) => this.app.workspace.trigger("hover-link", {
      event,
      source: RECENT_VIEW,
      hoverParent: this.leaf,
      targetEl: title,
      linktext: path
    });
    title.oncontextmenu = (event) => {
      event.preventDefault();
      const menu = new import_obsidian4.Menu();
      menu.addItem((item) => item.setTitle(t("Open in new tab")).setIcon("file-plus").onClick(() => open(event, true)));
      this.app.workspace.trigger("file-menu", menu, file, "link-context-menu");
      menu.addSeparator();
      menu.addItem((item) => item.setTitle(t("Remove from list")).setIcon("x").onClick(() => this.recent.remove(path, list)));
      this.addClear(menu, list);
      menu.showAtMouseEvent(event);
    };
    const drag = this.app.dragManager;
    if (typeof (drag == null ? void 0 : drag.dragFile) === "function" && typeof drag.onDragStart === "function") {
      title.draggable = true;
      title.ondragstart = (event) => {
        try {
          drag.onDragStart(event, drag.dragFile(event, file));
        } catch (e) {
          event.preventDefault();
        }
      };
    }
    const remove = row.createEl("button", { cls: "clickable-icon wa-recent-remove" });
    remove.type = "button";
    remove.setAttribute("aria-label", t("Remove from list"));
    (0, import_obsidian4.setIcon)(remove, "x");
    remove.onclick = () => this.recent.remove(path, list);
  }
};

// src/files/features/recent-files/manager.ts
var RecentFilesManager = class {
  constructor(plugin) {
    this.plugin = plugin;
    this.scope = new LifecycleScope();
    this.include = () => true;
    this.running = false;
    this.disposed = false;
    this.registered = false;
    this.renamePending = false;
    this.store = new RecentStore(plugin);
  }
  get settings() {
    return this.plugin.settings.myFiles.recentFiles;
  }
  get available() {
    return this.registered && !this.disposed && recentEnabled(this.plugin.settings.myFiles);
  }
  get data() {
    return this.store.data;
  }
  get list() {
    if (!this.settings.trackOpened)
      return "edited";
    if (!this.settings.trackEdited)
      return "opened";
    return this.data.activeList;
  }
  async initialize() {
    var _a, _b;
    const { workspace } = this.plugin.app;
    try {
      this.plugin.registerView(RECENT_VIEW, (leaf) => new RecentFilesView(leaf, this));
    } catch (e) {
      new import_obsidian5.Notice(t("Recent files view unavailable. Disable the standalone Recent Files plugin and restart."));
      return;
    }
    this.registered = true;
    (_b = (_a = this.plugin).registerHoverLinkSource) == null ? void 0 : _b.call(_a, RECENT_VIEW, { display: t("Recent files"), defaultMod: true });
    this.plugin.addCommand({
      id: "recent-files-open",
      name: t("Open recent files"),
      checkCallback: (checking) => {
        if (!this.available)
          return false;
        if (!checking)
          handleChange(() => this.reveal());
        return true;
      }
    });
    await this.store.load();
    workspace.onLayoutReady(() => {
      if (this.disposed)
        return;
      if (this.available)
        this.prune({ dropMissing: true });
      else
        workspace.detachLeavesOfType(RECENT_VIEW);
    });
  }
  async reveal() {
    const { workspace } = this.plugin.app;
    let leaf = workspace.getLeavesOfType(RECENT_VIEW)[0];
    if (!leaf) {
      const master = this.plugin.sidebarManager.getMasterFor(RECENT_VIEW);
      if (master) {
        await workspace.revealLeaf(master);
        await this.plugin.sidebarManager.contextualFeature.checkActiveBindingValidity();
        return;
      }
      const target = workspace.getLeftLeaf(false);
      if (!target)
        return;
      await target.setViewState({ type: RECENT_VIEW });
      leaf = target;
    }
    await workspace.revealLeaf(leaf);
  }
  onload() {
    this.syncFeatures();
  }
  syncFeatures() {
    if (this.disposed)
      return;
    if (!this.available) {
      this.onunload();
      return;
    }
    const wasRunning = this.running;
    const { workspace, vault, metadataCache } = this.plugin.app;
    this.scope.reset();
    this.running = true;
    this.updateFilter();
    this.scope.event(workspace, workspace.on("file-open", (file) => {
      if (file && this.settings.trackOpened)
        this.track("opened", file);
      this.refreshViews(true);
    }));
    if (this.settings.trackEdited) {
      this.scope.event(workspace, workspace.on("quick-preview", (file) => {
        if (this.settings.trackEdited)
          this.track("edited", file);
      }));
    }
    this.scope.event(vault, vault.on("rename", (file, oldPath) => {
      const moved = remap(this.data, oldPath, file.path);
      if (moved)
        this.store.save();
      if (this.renamePending || !moved && !this.hasPath(file.path))
        return;
      this.renamePending = true;
      queueMicrotask(() => {
        this.renamePending = false;
        if (!this.disposed)
          this.prune();
      });
    }));
    this.scope.event(vault, vault.on("delete", (file) => {
      if (remap(this.data, file.path))
        this.changed();
    }));
    if (this.settings.omittedTags.length) {
      this.scope.event(metadataCache, metadataCache.on("changed", (file) => {
        if (this.hasPath(file.path))
          this.prune();
      }));
    }
    this.prune({ dropMissing: true });
    if (!wasRunning && workspace.layoutReady)
      this.refreshLayout();
  }
  updateFilter() {
    try {
      this.include = createFilter(this.plugin.app, this.settings);
    } catch (e) {
      new import_obsidian5.Notice(t("Invalid exclusion pattern. The previous filters are still active."));
    }
  }
  track(list, file) {
    if (!this.available || !(file instanceof import_obsidian5.TFile))
      return;
    if (this.data[list][0] === file.path)
      return;
    if (this.include(file) && record(this.data, list, file.path, this.settings.maxLength))
      this.changed();
  }
  file(path) {
    const file = this.plugin.app.vault.getAbstractFileByPath(path);
    return file instanceof import_obsidian5.TFile ? file : null;
  }
  hasPath(path) {
    return this.data.opened.includes(path) || this.data.edited.includes(path);
  }
  prune({ dropMissing = false } = {}) {
    if (!this.running || !this.plugin.app.workspace.layoutReady)
      return;
    const changed = transform(this.data, (path) => {
      const file = this.file(path);
      if (!file)
        return dropMissing ? void 0 : path;
      return this.include(file) ? path : void 0;
    }, this.settings.maxLength);
    if (changed)
      this.store.save();
    this.refreshViews();
  }
  select(list) {
    if (!this.settings.trackEdited || !this.settings.trackOpened || list === this.data.activeList)
      return;
    this.data.activeList = list;
    this.changed();
  }
  remove(path, list = this.list) {
    const index = this.data[list].indexOf(path);
    if (index < 0)
      return;
    this.data[list].splice(index, 1);
    this.changed();
  }
  clear(list) {
    if (!list || list === "opened")
      this.data.opened = [];
    if (!list || list === "edited")
      this.data.edited = [];
    this.changed();
  }
  changed() {
    this.store.save();
    this.refreshViews();
  }
  refreshViews(highlightOnly = false) {
    for (const leaf of this.plugin.app.workspace.getLeavesOfType(RECENT_VIEW)) {
      if (!(leaf.view instanceof RecentFilesView))
        continue;
      if (highlightOnly)
        leaf.view.highlight();
      else
        leaf.view.render();
    }
  }
  refreshLayout() {
    handleChange(async () => {
      await this.plugin.sidebarManager.refreshView(RECENT_VIEW);
      if (!this.disposed && this.registered && !this.available) {
        this.plugin.app.workspace.detachLeavesOfType(RECENT_VIEW);
      }
    });
  }
  onunload() {
    if (!this.running)
      return;
    this.running = false;
    this.scope.dispose();
    this.refreshLayout();
  }
  dispose() {
    this.disposed = true;
    this.running = false;
    this.scope.dispose();
    void this.store.stop().catch(() => {
    });
  }
};

// src/files/manager.ts
var FilesManager = class {
  constructor(app, plugin) {
    this.plugin = plugin;
    this.hideFolders = new HideFoldersFeature(app, plugin);
    this.recentFiles = new RecentFilesManager(plugin);
  }
  initialize() {
    return this.recentFiles.initialize();
  }
  async onload() {
    await this.syncFeatures();
  }
  async syncFeatures() {
    const files = this.plugin.settings.myFiles;
    if (files.enabled && files.hideFolders.enabled)
      await this.hideFolders.onload();
    else
      this.hideFolders.onunload();
    this.recentFiles.syncFeatures();
  }
  onunload() {
    this.hideFolders.onunload();
    this.recentFiles.onunload();
  }
  dispose() {
    this.hideFolders.onunload();
    this.recentFiles.dispose();
  }
};

// src/utils/settings/access.ts
function field(root, path, optional) {
  const keys = path.split(".");
  let cursor = root;
  for (const key of keys) {
    if (!key || ["__proto__", "prototype", "constructor"].includes(key) || !cursor || typeof cursor !== "object" || Array.isArray(cursor) || !Object.prototype.hasOwnProperty.call(cursor, key) && !(keys.length === 1 && optional.includes(path))) {
      throw new Error("Invalid settings path");
    }
    cursor = cursor[key];
  }
  if (cursor !== void 0 && !["string", "number", "boolean"].includes(typeof cursor)) {
    throw new Error("Expected a scalar setting");
  }
  return { keys, value: cursor };
}
var SettingsAccess = class {
  constructor(current, save, options = {}, edits = /* @__PURE__ */ new Map()) {
    this.current = current;
    this.save = save;
    this.options = options;
    this.edits = edits;
  }
  /** Track the latest intent even if refreshing the settings tree rebuilds the control. */
  beginEdit(path) {
    var _a;
    const revision = ((_a = this.edits.get(path)) != null ? _a : 0) + 1;
    this.edits.set(path, revision);
    return () => !this.isClosed() && this.edits.get(path) === revision;
  }
  isClosed() {
    var _a, _b, _c;
    return (_c = (_b = (_a = this.options).isClosed) == null ? void 0 : _b.call(_a)) != null ? _c : false;
  }
  read(path) {
    var _a;
    return field(this.current(), path, (_a = this.options.optional) != null ? _a : []).value;
  }
  async write(path, value) {
    var _a;
    if (this.isClosed())
      return;
    const original = this.current();
    const { keys, value: before } = field(original, path, (_a = this.options.optional) != null ? _a : []);
    if (Object.is(before, value))
      return;
    if (before !== void 0 && typeof value !== typeof before || !["string", "number", "boolean"].includes(typeof value) || typeof value === "number" && !Number.isFinite(value)) {
      throw new Error("Invalid settings value");
    }
    const next = this.options.immutable ? { ...original } : original;
    let parent = next;
    for (const key of keys.slice(0, -1)) {
      const child = parent[key];
      parent = this.options.immutable ? parent[key] = { ...child } : child;
    }
    parent[keys[keys.length - 1]] = value;
    return this.save(next);
  }
};

// src/utils/settings/fields.ts
function fieldsFor(rows2, settings) {
  return {
    field(def) {
      const read = () => {
        const stored = settings.read(def.path);
        return def.fromStorage ? def.fromStorage(stored) : stored;
      };
      const change = async (input) => {
        var _a, _b;
        const kind = def.control.type;
        if (kind === "number" || kind === "slider") {
          if (typeof input !== "number" || !Number.isFinite(input))
            return;
        } else if (typeof input !== (kind === "toggle" ? "boolean" : "string"))
          return;
        if (def.validate && !def.validate(input))
          return;
        if (def.control.type === "dropdown" && !Object.prototype.hasOwnProperty.call(def.control.options, String(input)))
          return;
        const value = def.toStorage ? def.toStorage(input) : input;
        if (Object.is(settings.read(def.path), value))
          return;
        const isCurrent = settings.beginEdit(def.path);
        const saved = settings.write(def.path, value);
        try {
          (_a = def.refresh) == null ? void 0 : _a.call(def);
        } finally {
          await saved;
        }
        if (isCurrent() && Object.is(settings.read(def.path), value)) {
          await ((_b = def.onChanged) == null ? void 0 : _b.call(def, value));
        }
      };
      rows2.field(def.name, def.desc, def.control, read, change, def.aliases, def.visible, def.path);
    }
  };
}
var editsByOwner = /* @__PURE__ */ new WeakMap();
function settingsOf(owner) {
  let edits = editsByOwner.get(owner);
  if (!edits) {
    edits = /* @__PURE__ */ new Map();
    editsByOwner.set(owner, edits);
  }
  return new SettingsAccess(
    () => owner.settings,
    () => {
      var _a, _b;
      return (_b = (_a = owner.persistSettings) == null ? void 0 : _a.call(owner)) != null ? _b : owner.saveSettings();
    },
    { isClosed: () => {
      var _a, _b;
      return (_b = (_a = owner.settingsWriter) == null ? void 0 : _a.isClosed()) != null ? _b : false;
    } },
    edits
  );
}

// src/setting-rows.ts
var import_obsidian6 = require("obsidian");
function rows(target) {
  if ("field" in target)
    return target;
  const translate = (key) => t(key);
  const custom = (key, desc, render) => {
    const row = new import_obsidian6.Setting(target).setName(translate(key));
    if (desc)
      row.setDesc(translate(desc));
    render(row);
  };
  return {
    custom,
    field(key, desc, control, read, write) {
      custom(key, desc, (row) => {
        const change = (v) => {
          handleChange(() => write(v));
        };
        switch (control.type) {
          case "toggle":
            row.addToggle((c) => c.setValue(Boolean(read())).onChange(change));
            break;
          case "slider":
            row.addSlider(
              (c) => c.setLimits(control.min, control.max, control.step).setValue(Number(read())).setDynamicTooltip().onChange(change)
            );
            break;
          case "dropdown":
            row.addDropdown(
              (c) => c.addOptions(control.options).setValue(String(read())).onChange(change)
            );
            break;
          case "textarea":
            row.addTextArea(
              (c) => {
                var _a;
                return c.setPlaceholder((_a = control.placeholder) != null ? _a : "").setValue(String(read())).onChange(change);
              }
            );
            break;
          case "number":
            row.addText((c) => c.setValue(String(read())).onChange((value) => change(Number(value))));
            break;
          case "text":
            row.addText(
              (c) => {
                var _a;
                return c.setPlaceholder((_a = control.placeholder) != null ? _a : "").setValue(String(read())).onChange(change);
              }
            );
            break;
        }
      });
    }
  };
}
function createToggledSubSection(refresh, containerEl, key, isEnabled, onToggle, renderBody) {
  const title = t(key);
  if ("field" in containerEl) {
    const group = containerEl.section(key, false);
    group.field(
      key,
      void 0,
      { type: "toggle" },
      isEnabled,
      async (value) => {
        await onToggle(value);
        refresh();
      }
    );
    if (isEnabled())
      renderBody(group);
    return;
  }
  const details = containerEl.createEl("details", { cls: "assistant-module-frame" });
  const summary = details.createEl("summary", { cls: "assistant-settings-section-header" });
  const titleEl = summary.createEl("span");
  titleEl.innerText = title;
  const toggleContainer = summary.createEl("span");
  toggleContainer.addEventListener("click", (e) => e.stopPropagation());
  new import_obsidian6.ToggleComponent(toggleContainer).setValue(isEnabled()).onChange((value) => {
    handleChange(async () => {
      await onToggle(value);
      content.empty();
      renderContent();
    });
  });
  const content = details.createEl("div");
  function renderContent() {
    if (isEnabled())
      renderBody(content);
    else
      content.createEl("div", { text: t("Feature is disabled."), cls: "setting-item-description" });
  }
  renderContent();
}

// src/files/settings-ui.ts
var import_obsidian7 = require("obsidian");
function renderFilesSettings(target, manager, refresh) {
  const { plugin, hideFolders, recentFiles } = manager;
  const enabled = () => plugin.settings.myFiles.enabled;
  createToggledSubSection(
    refresh,
    target,
    "Hide folders",
    () => hideFolders.settings.enabled,
    moduleToggle(plugin, () => hideFolders.settings, hideFolders, enabled),
    (el) => renderFoldersSettings(el, hideFolders)
  );
  createToggledSubSection(
    refresh,
    target,
    "Recent files",
    () => recentFiles.settings.enabled,
    moduleToggle(plugin, () => recentFiles.settings, recentFiles, enabled),
    (el) => renderRecentSettings(el, recentFiles)
  );
}
function renderRecentSettings(target, manager) {
  const { plugin, settings } = manager;
  const controls = rows(target);
  const fields = fieldsFor(controls, settingsOf(plugin));
  const sync = () => manager.syncFeatures();
  fields.field({
    name: "Track recently opened files",
    path: "myFiles.recentFiles.trackOpened",
    control: { type: "toggle" },
    onChanged: sync
  });
  fields.field({
    name: "Track recently edited files",
    path: "myFiles.recentFiles.trackEdited",
    desc: "The list switch appears when both histories are enabled.",
    control: { type: "toggle" },
    onChanged: sync
  });
  const commit = () => handleChange(async () => {
    await plugin.saveSettings();
    if (!plugin.settingsWriter.isClosed())
      sync();
  });
  controls.custom("Maximum files per list", void 0, (row) => {
    row.addText((text) => {
      text.setValue(String(settings.maxLength));
      text.inputEl.type = "number";
      text.inputEl.min = "1";
      text.inputEl.addEventListener("blur", () => {
        const limit = Number(text.inputEl.value);
        if (!Number.isSafeInteger(limit) || limit < 1) {
          text.setValue(String(settings.maxLength));
          new import_obsidian7.Notice(t("Enter a positive integer."));
        } else if (limit !== settings.maxLength) {
          settings.maxLength = limit;
          commit();
        }
      });
    });
  });
  for (const key of ["omittedPaths", "omittedTags"]) {
    const name = key === "omittedPaths" ? "Excluded file paths" : "Excluded frontmatter tags";
    controls.custom(name, "One regular expression per line. Applies to both lists.", (row) => {
      row.addTextArea((text) => {
        text.setValue(settings[key].join("\n")).setPlaceholder(key === "omittedPaths" ? "^Journal/" : "^private$");
        text.inputEl.rows = 3;
        text.inputEl.addEventListener("blur", () => {
          const patterns = text.inputEl.value.split("\n").map((line) => line.trim()).filter(Boolean);
          if (patterns.join("\n") === settings[key].join("\n"))
            return;
          try {
            patterns.forEach((pattern) => new RegExp(pattern));
          } catch (e) {
            text.setValue(settings[key].join("\n"));
            new import_obsidian7.Notice(t("Invalid exclusion pattern. The previous filters are still active."));
            return;
          }
          settings[key] = patterns;
          commit();
        });
      });
    });
  }
  fields.field({
    name: "Exclude bookmarked files",
    path: "myFiles.recentFiles.omitBookmarks",
    control: { type: "toggle" },
    onChanged: sync
  });
  controls.custom("Clear all recent files", "Removes both histories. Files in your vault are kept.", (row) => {
    row.addButton((button) => button.setButtonText(t("Clear both lists")).setWarning().onClick(() => manager.clear()));
  });
}
function renderFoldersSettings(containerEl, manager) {
  const plugin = manager.plugin;
  const settings = manager.settings;
  rows(containerEl).field(
    "Folders to hide",
    "The names of the folders to hide, one per line. Either exact folder-names, startsWith::FOLDERPREFIX, or endsWith::FOLDERSUFFIX",
    { type: "textarea", placeholder: t("attachments\nendsWith::_attachments") },
    () => settings.attachmentFolderNames.join("\n"),
    async (value) => {
      const newSettingsValue = value.split("\n");
      await manager.removeSpecificFoldersFromObsidianIgnoreList(
        settings.attachmentFolderNames.filter((e) => !newSettingsValue.includes(e))
      );
      settings.attachmentFolderNames = newSettingsValue;
      await plugin.saveSettings();
      await manager.updateObsidianIgnoreList();
      manager.processFolders(true);
    }
  );
  rows(containerEl).field(
    "Ignore Upper/lowercase",
    "If enabled, 'SOMEFOLDER', 'someFolder', or 'sOmeFoldEr' will all be treated the same and matched.",
    { type: "toggle" },
    () => settings.matchCaseInsensitive,
    async (value) => {
      await manager.removeSpecificFoldersFromObsidianIgnoreList(settings.attachmentFolderNames);
      settings.matchCaseInsensitive = value;
      await plugin.saveSettings();
      await manager.updateObsidianIgnoreList();
      manager.processFolders(true);
    }
  );
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Hide configured folders",
    desc: "If the configured folders should be hidden or not",
    control: { type: "toggle" },
    path: "myFiles.hideFolders.areFoldersHidden",
    onChanged: async () => {
      await manager.updateObsidianIgnoreList();
      manager.updateUI();
      manager.processFolders(true);
    }
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Add Hidden Folders to Obsidian Exclusion-List",
    desc: "Excluded files will be hidden in Search, Graph View, and Unlinked Mentions, less noticeable in Quick Switcher and link suggestions.",
    control: { type: "toggle" },
    path: "myFiles.hideFolders.addHiddenFoldersToObsidianIgnoreList",
    onChanged: (value) => manager.updateObsidianIgnoreList(!value)
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: 'Hide bottom status-bar "Folders are Hidden" indicator',
    desc: "If enable there will be no bottom-bar indicator-text telling you if this plugin is active.",
    control: { type: "toggle" },
    path: "myFiles.hideFolders.hideBottomStatusBarIndicatorText",
    onChanged: (value) => {
      var _a;
      if (value) {
        (_a = manager.statusBarItem) == null ? void 0 : _a.remove();
        manager.statusBarItem = null;
      } else
        manager.createBottomStatusBarIndicatorTextItem();
    }
  });
  let experimental;
  if ("field" in containerEl)
    experimental = containerEl.section("Experimental & Unstable Settings");
  else {
    const experimentalSection = containerEl.createEl("details", {
      cls: "assistant-module-frame assistant-settings-subsection"
    });
    experimentalSection.createEl("summary", {
      cls: "assistant-settings-section-header",
      text: t("Experimental & Unstable Settings")
    });
    experimental = experimentalSection.createDiv();
  }
  fieldsFor(rows(experimental), settingsOf(plugin)).field({
    name: "[EXPERIMENTAL] Compatibility: quick-explorer by pjeby",
    desc: "[WARNING: UNSTABLE] Also hide hidden folders in the https://github.com/pjeby/quick-explorer plugin. Not affiliated with quick-explorer's author.",
    control: { type: "toggle" },
    path: "myFiles.hideFolders.enableCompatQuickExplorer"
  });
}

// src/statusbar/spooler.ts
var Spooler = class {
  constructor(plugin, callback) {
    this.disposed = false;
    this.plugin = plugin;
    this.mutex = false;
    this.spooler = 0;
    this.callback = callback;
    this.observer = new MutationObserver((list, _) => {
      if (!this.mutex && list.some(
        (mutation) => mutation.type == "childList" && mutation.addedNodes.length > 0
      )) {
        this.spoolFix(0);
      }
    });
    this.spoolFix(0);
  }
  /**
   * Disable automatic spooling.
   */
  disableObserver() {
    this.observer.disconnect();
  }
  /**
   * Enable automatic spooling.
   */
  enableObserver() {
    if (this.disposed || !this.plugin.statusBar)
      return;
    this.observer.observe(this.plugin.statusBar, { childList: true });
  }
  dispose() {
    this.disposed = true;
    window.clearTimeout(this.spooler);
    this.disableObserver();
  }
  /**
   * Schedule status bar elements to be reordered.
   * 
   * @param timeout 
   */
  spoolFix(timeout = 1e3) {
    if (this.disposed)
      return;
    clearTimeout(this.spooler);
    this.spooler = window.setTimeout(() => {
      if (this.disposed)
        return;
      if (this.mutex) {
        this.spoolFix();
      } else {
        this.mutex = true;
        this.disableObserver();
        try {
          this.callback(this.plugin);
        } catch (e) {
          console.error("Assistant: status bar reorder failed", e);
        } finally {
          this.mutex = false;
          if (!this.disposed)
            this.enableObserver();
        }
      }
    }, timeout);
  }
};

// src/statusbar/parser.ts
var ignoredClasses = [
  "mod-clickable",
  "status-bar-item",
  "statusbar-organizer-hidden",
  "statusbar-organizer-element-hidden"
];
function getStatusBarElements(statusBar) {
  const elements = [];
  const pluginElementCount = {};
  Array.from(statusBar.children).forEach((element) => {
    let id = element.getAttribute("data-statusbar-organizer-id");
    let name, index;
    if (id == null) {
      name = Array.from(element.classList).filter((x) => !ignoredClasses.includes(x)).join("-");
      index = name in pluginElementCount ? pluginElementCount[name] + 1 : 1;
      id = generateElementId(name, index);
      element.setAttribute("data-statusbar-organizer-id", id);
    } else {
      const parsed = parseElementId(id);
      name = parsed.name;
      index = parsed.index;
    }
    pluginElementCount[name] = Math.max(
      index,
      name in pluginElementCount ? pluginElementCount[name] : 0
    );
    elements.push({
      name,
      index,
      id,
      element
    });
  });
  return elements;
}
function generateElementId(name, index) {
  return `${name};${index}`;
}
function parseElementId(id) {
  const parts = id.split(";");
  const index = Number.parseInt(parts.pop());
  const name = parts.join(";");
  return {
    name,
    index
  };
}

// src/statusbar/organizer.ts
function fixOrder(plugin) {
  if (!plugin.statusBar)
    return;
  const elements = getStatusBarElements(plugin.statusBar);
  const status = plugin.settings.status;
  if (!status)
    return;
  const known = [];
  const orphans = [];
  for (const element of elements) {
    plugin.rememberElementState(element.element);
    if (element.id in status) {
      const myStatus = status[element.id];
      known.push([element, myStatus.position]);
      if (myStatus.visible)
        element.element.removeClass("statusbar-organizer-element-hidden");
      else
        element.element.addClass("statusbar-organizer-element-hidden");
    } else {
      orphans.push(element.element);
    }
  }
  const orderedElements = known.sort((a, b) => a[1] - b[1]).map((x) => x[0].element);
  const allElements = orderedElements.concat(orphans);
  for (const [i, element] of allElements.entries()) {
    if (element)
      element.style.order = (i + 1).toString();
  }
}

// src/statusbar/manager.ts
var HIDDEN_ELEMENT_CLASS = "statusbar-organizer-element-hidden";
var StatusBarManager = class {
  constructor(app, plugin) {
    this.spooler = null;
    this.isLoaded = false;
    this.loadGeneration = 0;
    this.elementSnapshots = /* @__PURE__ */ new Map();
    this.app = app;
    this.plugin = plugin;
    this.settings = this.plugin.settings.myStatusBar;
  }
  async onload() {
    if (this.isLoaded)
      return;
    this.isLoaded = true;
    const generation = ++this.loadGeneration;
    this.statusBar = document.querySelector(".status-bar");
    if (!this.statusBar) {
      this.app.workspace.onLayoutReady(() => {
        if (!this.isLoaded || generation !== this.loadGeneration)
          return;
        this.statusBar = document.querySelector(".status-bar");
        if (this.statusBar)
          this.initializeManager();
      });
      return;
    }
    this.initializeManager();
  }
  initializeManager() {
    if (!this.statusBar)
      return;
    if (this.spooler)
      this.spooler.dispose();
    this.spooler = new Spooler(this, fixOrder);
    fixOrder(this);
    this.spooler.enableObserver();
  }
  onunload() {
    if (!this.isLoaded)
      return;
    this.isLoaded = false;
    this.loadGeneration++;
    if (this.spooler)
      this.spooler.dispose();
    this.spooler = null;
    this.restoreManagedElementState();
  }
  refreshAfterSoftStartup() {
    if (!this.isLoaded || !this.statusBar || !this.spooler)
      return;
    this.spooler.spoolFix(0);
  }
  saveSettings() {
    return this.plugin.saveSettings();
  }
  async saveStatus(currentBarStatus) {
    this.settings.status = currentBarStatus;
    await this.saveSettings();
  }
  rememberElementState(element) {
    if (this.elementSnapshots.has(element))
      return;
    this.elementSnapshots.set(element, {
      order: element.style.order,
      hadHiddenClass: element.hasClass(HIDDEN_ELEMENT_CLASS)
    });
  }
  restoreManagedElementState() {
    this.elementSnapshots.forEach((snapshot, element) => {
      if (!element.isConnected)
        return;
      element.style.order = snapshot.order;
      element.toggleClass(HIDDEN_ELEMENT_CLASS, snapshot.hadHiddenClass);
    });
    this.elementSnapshots.clear();
  }
  /**
   * Merge information about status bar elements based on
   * the saved settings and the state of the actual status bar.
   */
  async consolidateSettingsAndElements(persistDiscovery = true) {
    var _a;
    const loadedElementStatus = this.settings.status || {};
    if (!this.statusBar) {
      return { rows: [], barStatus: {}, existsStatus: {} };
    }
    const unorderedStatusBarElements = getStatusBarElements(this.statusBar);
    const defaultElementStatus = {};
    for (const [index, statusBarElement] of unorderedStatusBarElements.entries()) {
      defaultElementStatus[statusBarElement.id] = {
        position: index,
        visible: true
      };
    }
    const barStatus = {};
    const existsStatus = {};
    for (const [index, status] of Object.entries(loadedElementStatus)) {
      barStatus[index] = status;
      existsStatus[index] = index in defaultElementStatus;
    }
    let insertPosition = Object.keys(barStatus).length + 1;
    let foundNewElement = false;
    for (const element of unorderedStatusBarElements) {
      if (element.id in barStatus)
        continue;
      const status = defaultElementStatus[element.id];
      status.position = insertPosition++;
      barStatus[element.id] = status;
      existsStatus[element.id] = true;
      foundNewElement = true;
    }
    const disabledStatusBarElements = Object.keys(loadedElementStatus).filter((x) => !existsStatus[x]).map((x) => {
      const parsed = parseElementId(x);
      return {
        name: parsed.name,
        index: parsed.index,
        id: x
      };
    });
    const rows2 = unorderedStatusBarElements.concat(disabledStatusBarElements).map((x) => [x, barStatus[x.id].position]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    if (persistDiscovery) {
      if (foundNewElement)
        await this.saveStatus(barStatus);
      (_a = this.spooler) == null ? void 0 : _a.spoolFix(0);
    }
    return {
      rows: rows2,
      barStatus,
      existsStatus
    };
  }
};

// src/statusbar/rows.ts
var import_obsidian8 = require("obsidian");
var dragging;
function cloneChildren(source, target) {
  Array.from(source.childNodes).forEach((child) => {
    target.appendChild(child.cloneNode(true));
  });
}
async function initializeRows(plugin, settingsContainer) {
  settingsContainer.empty();
  dragging = false;
  const { rows: rows2, barStatus, existsStatus } = await plugin.consolidateSettingsAndElements(false);
  const rowsContainer = document.createElement("div");
  rowsContainer.addClass("statusbar-organizer-rows-container");
  settingsContainer.appendChild(rowsContainer);
  const nameCollisions = {};
  for (const element of rows2) {
    if (element.name in nameCollisions)
      nameCollisions[element.name]++;
    else
      nameCollisions[element.name] = 0;
  }
  for (const row of rows2) {
    const currentStatus = barStatus[row.id];
    const currentExists = existsStatus[row.id];
    const entry = document.createElement("div");
    entry.addClass("statusbar-organizer-row");
    if (!currentExists) {
      entry.addClass("statusbar-organizer-row-disabled");
      entry.setAttribute("aria-label", t("This element is currently not present in the status bar."));
    }
    if (!currentStatus.visible)
      entry.addClass("statusbar-organizer-row-hidden");
    entry.setAttribute("data-statusbar-organizer-id", row.id);
    row.entry = entry;
    rowsContainer.appendChild(entry);
    const handle = document.createElement("span");
    handle.addClass("statusbar-organizer-row-handle");
    handle.setAttribute("aria-label", t("Drag to reorder"));
    handle.addEventListener(
      "mousedown",
      (event) => handleMouseDown(event, plugin, barStatus, existsStatus, settingsContainer, rowsContainer, rows2, row)
    );
    entry.appendChild(handle);
    const formattedName = row.name.replace(/^plugin-(obsidian-)?/, "").split("-").map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(" ") + (nameCollisions[row.name] ? ` (${row.index})` : "");
    const titleSpan = document.createElement("span");
    titleSpan.addClass("statusbar-organizer-row-title");
    titleSpan.textContent = formattedName;
    entry.appendChild(titleSpan);
    const previewSpan = document.createElement("span");
    previewSpan.addClass("statusbar-organizer-row-preview");
    if (currentExists) {
      cloneChildren(row.element, previewSpan);
    }
    entry.appendChild(previewSpan);
    const visibilitySpan = document.createElement("span");
    visibilitySpan.addClass("statusbar-organizer-row-visibility");
    visibilitySpan.setAttribute("aria-label", currentExists ? t("Visibility") : t("Remove orphan"));
    visibilitySpan.onclick = observe(async () => {
      if (currentExists)
        await toggleVisibility(plugin, barStatus, row);
      else
        await removeOrphan(plugin, rowsContainer, barStatus, row);
    });
    (0, import_obsidian8.setIcon)(visibilitySpan, currentExists ? currentStatus.visible ? "eye" : "eye-off" : "trash-2");
    entry.appendChild(visibilitySpan);
  }
  return {
    rows: rows2,
    barStatus,
    rowsContainer
  };
}
async function toggleVisibility(plugin, barStatus, row) {
  var _a, _b, _c, _d;
  const status = barStatus[row.id];
  if (status.visible = !status.visible) {
    (_a = row.element) == null ? void 0 : _a.removeClass("statusbar-organizer-element-hidden");
    (_b = row.entry) == null ? void 0 : _b.removeClass("statusbar-organizer-row-hidden");
    (0, import_obsidian8.setIcon)(row.entry.children[3], "eye");
  } else {
    (_c = row.element) == null ? void 0 : _c.addClass("statusbar-organizer-element-hidden");
    (_d = row.entry) == null ? void 0 : _d.addClass("statusbar-organizer-row-hidden");
    (0, import_obsidian8.setIcon)(row.entry.children[3], "eye-off");
  }
  await plugin.saveStatus(barStatus);
}
async function removeOrphan(plugin, rowsContainer, barStatus, row) {
  rowsContainer.removeChild(row.entry);
  delete barStatus[row.id];
  for (const [entryIndex, entry] of Array.from(rowsContainer.children).entries())
    barStatus[entry.getAttribute("data-statusbar-organizer-id")].position = entryIndex;
  await plugin.saveStatus(barStatus);
}
function cloneRow(settingsContainer, barStatus, existsStatus, rowsContainer, event, row) {
  const realEntry = row.entry;
  realEntry.addClass("statusbar-organizer-row-clone");
  const fauxEntry = document.createElement("div");
  fauxEntry.addClass("statusbar-organizer-row");
  fauxEntry.addClass("statusbar-organizer-row-drag");
  if (!existsStatus[row.id])
    fauxEntry.addClass("statusbar-organizer-row-disabled");
  if (!barStatus[row.id].visible)
    fauxEntry.addClass("statusbar-organizer-row-hidden");
  settingsContainer.appendChild(fauxEntry);
  const containerX = settingsContainer.getBoundingClientRect().left;
  const containerY = settingsContainer.getBoundingClientRect().top;
  fauxEntry.style.left = realEntry.getBoundingClientRect().left - containerX + "px";
  fauxEntry.style.top = realEntry.getBoundingClientRect().top - containerY + "px";
  fauxEntry.style.width = realEntry.offsetWidth + "px";
  for (const child of Array.from(realEntry.children)) {
    const fauxSpan = document.createElement("span");
    fauxSpan.className = child.className;
    cloneChildren(child, fauxSpan);
    fauxEntry.appendChild(fauxSpan);
  }
  let offsetX = event.clientX - fauxEntry.getBoundingClientRect().left;
  let offsetY = event.clientY - fauxEntry.getBoundingClientRect().top;
  let index = Array.from(rowsContainer.children).indexOf(realEntry);
  return {
    stationaryRow: realEntry,
    movableRow: fauxEntry,
    offsetX: offsetX + containerX,
    offsetY: offsetY + containerY,
    index
  };
}
function deleteRowClone(settingsContainer, stationaryRow, movableRow) {
  stationaryRow.removeClass("statusbar-organizer-row-clone");
  settingsContainer.removeChild(movableRow);
}
function calculateRowIndex(event, rowsContainer, movableRow, stationaryRow, offsetX, offsetY, index) {
  movableRow.style.left = event.clientX - offsetX + "px";
  movableRow.style.top = event.clientY - offsetY + "px";
  const dist = movableRow.getBoundingClientRect().top - stationaryRow.getBoundingClientRect().top;
  if (Math.abs(dist) > stationaryRow.offsetHeight * 0.75) {
    const dir = dist / Math.abs(dist);
    const newIndex = Math.max(0, Math.min(index + dir, rowsContainer.children.length - 1));
    return newIndex;
  }
  return index;
}
function handlePositionChange(barStatus, existsStatus, rowsContainer, rows2, row, stationaryRow, newIndex) {
  const passedEntry = rowsContainer.children[newIndex];
  const passedId = passedEntry.getAttribute("data-statusbar-organizer-id");
  const statusBarChangeRequired = existsStatus[row.id] && existsStatus[passedId];
  if (statusBarChangeRequired && row.element) {
    const passedElement = rows2.filter((x) => x.id == passedId)[0].element;
    const temp = passedElement.style.order;
    passedElement.style.order = row.element.style.order;
    row.element.style.order = temp;
  }
  rowsContainer.removeChild(stationaryRow);
  if (newIndex != rowsContainer.children.length)
    rowsContainer.insertBefore(stationaryRow, rowsContainer.children[newIndex]);
  else
    rowsContainer.appendChild(stationaryRow);
  for (const [entryIndex, entry] of Array.from(rowsContainer.children).entries())
    barStatus[entry.getAttribute("data-statusbar-organizer-id")].position = entryIndex;
}
function handleMouseDown(event, plugin, barStatus, existsStatus, settingsContainer, rowsContainer, rows2, row) {
  if (dragging)
    return;
  dragging = true;
  let { stationaryRow, movableRow, offsetX, offsetY, index } = cloneRow(settingsContainer, barStatus, existsStatus, rowsContainer, event, row);
  function handleMouseMove(event2) {
    var _a, _b;
    (_a = plugin.spooler) == null ? void 0 : _a.disableObserver();
    const newIndex = calculateRowIndex(event2, rowsContainer, movableRow, stationaryRow, offsetX, offsetY, index);
    if (newIndex != index) {
      handlePositionChange(barStatus, existsStatus, rowsContainer, rows2, row, stationaryRow, newIndex);
      index = newIndex;
    }
    (_b = plugin.spooler) == null ? void 0 : _b.enableObserver();
  }
  window.addEventListener("mousemove", handleMouseMove);
  function handleMouseUp() {
    deleteRowClone(settingsContainer, stationaryRow, movableRow);
    dragging = false;
    window.removeEventListener("mouseup", handleMouseUp);
    window.removeEventListener("mousemove", handleMouseMove);
    handleChange(() => plugin.saveStatus(barStatus));
  }
  window.addEventListener("mouseup", handleMouseUp);
}

// src/statusbar/settings-ui.ts
function renderStatusBarSettings(containerEl, manager) {
  const plugin = manager;
  showSettings(plugin, containerEl);
}
async function showSettings(plugin, topContainer) {
  topContainer.empty();
  const settingsContainer = document.createElement("div");
  settingsContainer.addClass("statusbar-organizer-rows-container-wrapper");
  topContainer.appendChild(settingsContainer);
  await initializeRows(plugin, settingsContainer);
}

// src/plugins/manager.ts
var import_obsidian9 = require("obsidian");
var PluginsManager = class {
  constructor(app, plugin) {
    this.manifests = [];
    this.pendingTimeouts = /* @__PURE__ */ new Map();
    this.device = "desktop/global";
    this.scope = new LifecycleScope();
    this.isLoaded = false;
    this.startupOperationCounter = 0;
    this.startupOperations = /* @__PURE__ */ new Map();
    this.startupQueue = Promise.resolve();
    this.failedStartupInstances = /* @__PURE__ */ new Map();
    this.app = app;
    this.plugin = plugin;
  }
  get settings() {
    return this.plugin.settings.myPlugins;
  }
  get deviceSettings() {
    if (this.settings.dualConfigs && import_obsidian9.Platform.isMobile) {
      return this.settings.mobile || this.settings.desktop;
    }
    return this.settings.desktop;
  }
  async onload() {
    if (this.isLoaded || !this.settings.enabled)
      return;
    this.isLoaded = true;
    this.scope.reset();
    const runToken = this.scope.token();
    await this.refreshDeviceConfiguration();
    if (!this.isActiveRun(runToken))
      return;
    const startInitialPluginSetup = () => {
      if (!this.isActiveRun(runToken))
        return;
      void this.startInitialPluginSetup(runToken);
    };
    const workspace = this.app.workspace;
    if (workspace && workspace.layoutReady === false) {
      workspace.onLayoutReady(startInitialPluginSetup);
    } else {
      startInitialPluginSetup();
    }
  }
  async refreshDeviceConfiguration() {
    let changed = false;
    if (this.settings.dualConfigs && import_obsidian9.Platform.isMobile) {
      if (!this.settings.mobile) {
        this.settings.mobile = JSON.parse(JSON.stringify(this.settings.desktop));
        changed = true;
      }
      this.device = "mobile";
    } else {
      this.device = "desktop/global";
    }
    this.updateManifests();
    await this.setInitialPluginsConfiguration();
    if (changed) {
      await this.plugin.saveSettings();
    }
  }
  onunload() {
    if (!this.isLoaded)
      return;
    this.isLoaded = false;
    this.scope.dispose();
    this.pendingTimeouts.forEach((timeout) => window.clearTimeout(timeout));
    this.pendingTimeouts.clear();
    this.startupOperations.clear();
  }
  async setPluginStartup(pluginId) {
    if (!this.isLoaded || !this.settings.enabled)
      return;
    this.clearPendingStartup(pluginId);
    const runToken = this.scope.token();
    const operationToken = ++this.startupOperationCounter;
    this.startupOperations.set(pluginId, operationToken);
    try {
      await this.enqueueStartupOperation(async () => {
        var _a, _b;
        if (!this.isActiveRun(runToken, pluginId, operationToken))
          return;
        const obsidian3 = this.getObsidianPlugins();
        if (this.failedStartupInstances.has(pluginId)) {
          await this.runPluginLifecycleMutation(() => this.cleanupFailedStartup(pluginId));
          if (!this.isActiveRun(runToken, pluginId, operationToken))
            return;
        }
        const startupType = this.getPluginStartup(pluginId);
        const isActiveOnStartup = obsidian3.enabledPlugins.has(pluginId);
        const isRunning = Boolean((_b = (_a = obsidian3.plugins) == null ? void 0 : _a[pluginId]) == null ? void 0 : _b._loaded);
        switch (startupType) {
          case "disabled" /* disabled */:
            if (isActiveOnStartup || isRunning) {
              await this.runPluginLifecycleMutation(() => obsidian3.disablePluginAndSave(pluginId));
              if (!this.isActiveRun(runToken, pluginId, operationToken))
                return;
            }
            break;
          case "instant" /* instant */:
            if (!isActiveOnStartup) {
              await this.runPluginLifecycleMutation(() => this.enableManagedPlugin(pluginId, true));
              if (!this.isActiveRun(runToken, pluginId, operationToken))
                return;
              this.requestSoftStartupRefresh();
            } else if (!isRunning) {
              await this.runPluginLifecycleMutation(() => this.enableManagedPlugin(pluginId));
              if (!this.isActiveRun(runToken, pluginId, operationToken))
                return;
              this.requestSoftStartupRefresh();
            }
            break;
          case "short" /* short */:
          case "long" /* long */:
            if (isActiveOnStartup) {
              await this.runPluginLifecycleMutation(() => obsidian3.disablePluginAndSave(pluginId));
              if (!this.isActiveRun(runToken, pluginId, operationToken))
                return;
              this.scheduleDelayedStartup(pluginId, startupType, runToken, operationToken);
            } else if (!isRunning) {
              this.scheduleDelayedStartup(pluginId, startupType, runToken, operationToken);
            }
            break;
        }
      });
    } catch (e) {
      if (this.isActiveRun(runToken, pluginId, operationToken)) {
        console.error(t("Failed to load plugin {id} after delay:").replace("{id}", pluginId), e);
      }
    }
  }
  async startInitialPluginSetup(runToken) {
    while (this.getObsidianPlugins().loadingPluginId) {
      if (!this.isActiveRun(runToken))
        return;
      await new Promise((resolve) => window.setTimeout(resolve, 40));
    }
    for (const manifest of this.manifests) {
      if (!this.isActiveRun(runToken))
        return;
      await this.setPluginStartup(manifest.id);
    }
  }
  async enableManagedPlugin(pluginId, persist = false) {
    var _a, _b;
    const obsidian3 = this.getObsidianPlugins();
    const previousInstance = (_a = obsidian3.plugins) == null ? void 0 : _a[pluginId];
    try {
      const result = persist ? await obsidian3.enablePluginAndSave(pluginId) : await obsidian3.enablePlugin(pluginId);
      if (result === false)
        throw new Error(`Obsidian reported a failed plugin startup: ${pluginId}`);
    } catch (error) {
      const failedInstance = (_b = obsidian3.plugins) == null ? void 0 : _b[pluginId];
      if (failedInstance && failedInstance !== previousInstance) {
        this.failedStartupInstances.set(pluginId, failedInstance);
        try {
          await this.cleanupFailedStartup(pluginId);
        } catch (cleanupError) {
          console.error(`[Workspace Assistant] Failed to clean up plugin ${pluginId}:`, cleanupError);
        }
      }
      throw error;
    }
  }
  async cleanupFailedStartup(pluginId) {
    var _a, _b;
    const failedInstance = this.failedStartupInstances.get(pluginId);
    if (!failedInstance)
      return;
    const obsidian3 = this.getObsidianPlugins();
    if (((_a = obsidian3.plugins) == null ? void 0 : _a[pluginId]) === failedInstance) {
      await obsidian3.disablePlugin(pluginId);
      if (((_b = obsidian3.plugins) == null ? void 0 : _b[pluginId]) === failedInstance) {
        throw new Error(`Failed plugin instance is still registered: ${pluginId}`);
      }
    }
    this.failedStartupInstances.delete(pluginId);
  }
  enqueueStartupOperation(operation) {
    const queued = this.startupQueue.then(operation);
    this.startupQueue = queued.catch(() => void 0);
    return queued;
  }
  async runPluginLifecycleMutation(operation) {
    const configuredGap = this.deviceSettings.delayBetweenPlugins;
    const stabilizationDelay = Number.isFinite(configuredGap) ? Math.max(0, configuredGap) : 40;
    try {
      await operation();
    } finally {
      await new Promise((resolve) => window.setTimeout(resolve, stabilizationDelay));
    }
  }
  scheduleDelayedStartup(pluginId, startupType, runToken, operationToken) {
    const seconds = startupType === "short" /* short */ ? this.deviceSettings.shortDelaySeconds : this.deviceSettings.longDelaySeconds;
    const stagger = isNaN(this.deviceSettings.delayBetweenPlugins) ? 40 : this.deviceSettings.delayBetweenPlugins;
    const manifestIndex = this.manifests.findIndex((x) => x.id === pluginId);
    const delay = Math.max(0, manifestIndex) * stagger;
    const timeout = window.setTimeout(async () => {
      if (this.pendingTimeouts.get(pluginId) === timeout) {
        this.pendingTimeouts.delete(pluginId);
      }
      if (!this.isActiveRun(runToken, pluginId, operationToken))
        return;
      void this.runDelayedStartup(pluginId, startupType, runToken, operationToken);
    }, seconds * 1e3 + delay);
    this.pendingTimeouts.set(pluginId, timeout);
    this.scope.add(() => window.clearTimeout(timeout));
  }
  async runDelayedStartup(pluginId, startupType, runToken, operationToken) {
    try {
      await this.enqueueStartupOperation(async () => {
        var _a, _b;
        if (!this.isActiveRun(runToken, pluginId, operationToken) || this.getPluginStartup(pluginId) !== startupType)
          return;
        const obsidian3 = this.getObsidianPlugins();
        await this.cleanupFailedStartup(pluginId);
        if (!this.isActiveRun(runToken, pluginId, operationToken))
          return;
        if ((_b = (_a = obsidian3.plugins) == null ? void 0 : _a[pluginId]) == null ? void 0 : _b._loaded)
          return;
        if (this.settings.showConsoleLog) {
          console.log(t("Starting {id} after a {type} delay").replace("{id}", pluginId).replace("{type}", startupType));
        }
        await this.runPluginLifecycleMutation(() => this.enableManagedPlugin(pluginId));
        if (!this.isActiveRun(runToken, pluginId, operationToken))
          return;
        this.requestSoftStartupRefresh();
      });
    } catch (e) {
      if (this.isActiveRun(runToken, pluginId, operationToken)) {
        console.error(t("Failed to load plugin {id} after delay:").replace("{id}", pluginId), e);
      }
    }
  }
  clearPendingStartup(pluginId) {
    const pending = this.pendingTimeouts.get(pluginId);
    if (pending !== void 0) {
      window.clearTimeout(pending);
      this.pendingTimeouts.delete(pluginId);
    }
  }
  isActiveRun(token, pluginId, operationToken) {
    return this.isLoaded && this.settings.enabled && this.scope.isCurrent(token) && (pluginId === void 0 || this.startupOperations.get(pluginId) === operationToken);
  }
  requestSoftStartupRefresh() {
    var _a, _b;
    if (!this.isLoaded || !this.settings.enabled)
      return;
    (_a = this.plugin.statusBarManager) == null ? void 0 : _a.refreshAfterSoftStartup();
    (_b = this.plugin.sidebarManager) == null ? void 0 : _b.refreshAfterSoftStartup();
  }
  getPluginStartup(pluginId) {
    var _a, _b;
    return ((_b = (_a = this.deviceSettings.plugins) == null ? void 0 : _a[pluginId]) == null ? void 0 : _b.startupType) || this.deviceSettings.defaultStartupType || (this.getObsidianPlugins().enabledPlugins.has(pluginId) ? "instant" /* instant */ : "disabled" /* disabled */);
  }
  async setInitialPluginsConfiguration() {
    var _a, _b;
    let changed = false;
    for (const plugin of this.manifests) {
      if (!((_b = (_a = this.deviceSettings.plugins) == null ? void 0 : _a[plugin.id]) == null ? void 0 : _b.startupType)) {
        this.updatePluginSettingsWithNoSave(plugin.id, this.getPluginStartup(plugin.id));
        changed = true;
      }
    }
    if (changed)
      await this.plugin.saveSettings();
  }
  async updatePluginSettings(pluginId, startupType) {
    if (!isLoadingMethod(startupType))
      return;
    this.deviceSettings.plugins[pluginId] = { startupType };
    await this.plugin.saveSettings();
  }
  updatePluginSettingsWithNoSave(pluginId, startupType) {
    if (!isLoadingMethod(startupType))
      return;
    this.deviceSettings.plugins[pluginId] = { startupType };
  }
  updateManifests() {
    this.manifests = Object.values(this.getObsidianPlugins().manifests).filter((plugin) => plugin.id !== this.plugin.manifest.id && !(import_obsidian9.Platform.isMobile && plugin.isDesktopOnly)).sort((a, b) => a.name.localeCompare(b.name));
  }
  getObsidianPlugins() {
    return this.app.plugins;
  }
};

// src/plugins/settings-ui.ts
var import_obsidian10 = require("obsidian");
function renderPluginsSettings(containerEl, manager, refresh) {
  const view = new PluginsSettingsView(containerEl, manager, refresh);
  view.display();
}
var PluginsSettingsView = class {
  constructor(containerEl, manager, refresh) {
    this.refresh = refresh;
    this.dropdowns = [];
    this.containerEl = containerEl;
    this.manager = manager;
  }
  get settings() {
    return this.manager.settings;
  }
  async display() {
    const { containerEl } = this;
    if (!this.settings.enabled)
      return;
    rows(containerEl).custom("Separate desktop/mobile configuration", void 0, (row) => {
      row.setDesc(
        t(
          "Enable this if you want to have different settings depending whether you're using a desktop or mobile device. All of the settings below can be configured differently on desktop and mobile. You're currently using the {device} settings."
        ).replace("{device}", this.manager.device)
      ).addToggle((toggle) => {
        toggle.setValue(this.settings.dualConfigs).onChange(observe(async (value) => {
          this.settings.dualConfigs = value;
          await this.manager.refreshDeviceConfiguration();
          await this.manager.plugin.saveSettings();
          if ("field" in this.containerEl) {
            this.refresh();
            return;
          }
          this.containerEl.empty();
          await this.display();
        }));
      });
    });
    Object.entries({
      shortDelaySeconds: "Short delay (seconds)",
      longDelaySeconds: "Long delay (seconds)"
    }).forEach(([key, name]) => {
      rows(containerEl).custom(
        name,
        void 0,
        (row) => row.addText(
          (text) => text.setValue(this.manager.deviceSettings[key].toString()).onChange(observe(async (value) => {
            const parsed = Number(value);
            if (!Number.isFinite(parsed) || parsed < 0) {
              text.setValue(this.manager.deviceSettings[key].toString());
              return;
            }
            this.manager.deviceSettings[key] = Number(parsed.toFixed(3));
            await this.manager.plugin.saveSettings();
          }))
        )
      );
    });
    rows(containerEl).custom("Default startup type for new plugins", void 0, (row) => {
      row.addDropdown((dropdown) => {
        dropdown.addOption("", t("Nothing configured"));
        this.addDelayOptions(dropdown);
        dropdown.setValue(this.manager.deviceSettings.defaultStartupType || "").onChange(observe(async (value) => {
          this.manager.deviceSettings.defaultStartupType = isLoadingMethod(value) ? value : null;
          await this.manager.plugin.saveSettings();
        }));
      });
    });
    rows(containerEl).field(
      "Show plugin descriptions",
      void 0,
      { type: "toggle" },
      () => this.manager.deviceSettings.showDescriptions,
      async (value) => {
        this.manager.deviceSettings.showDescriptions = value;
        await this.manager.plugin.saveSettings();
        this.buildPluginList();
      }
    );
    rows(containerEl).custom("Set the delay for all plugins at once", void 0, (row) => {
      row.addDropdown((dropdown) => {
        dropdown.addOption("", t("Set all plugins to be:"));
        this.addDelayOptions(dropdown);
        dropdown.onChange(observe(async (value) => {
          if (!isLoadingMethod(value))
            return;
          const pluginIds = this.manager.manifests.map((plugin) => plugin.id);
          pluginIds.forEach((pluginId) => {
            this.manager.deviceSettings.plugins[pluginId] = { startupType: value };
          });
          this.dropdowns.forEach((d) => d.setValue(value));
          dropdown.setValue("");
          await this.manager.plugin.saveSettings();
          for (const pluginId of pluginIds) {
            await this.manager.setPluginStartup(pluginId);
          }
        }));
      });
    });
    if ("field" in containerEl) {
      containerEl.onHide(() => {
        this.dropdowns = [];
        this.pluginListContainer = void 0;
      });
      containerEl.custom(
        "Plugins",
        void 0,
        (row) => this.showList(row.settingEl.createDiv({ cls: "workspace-native-list" })),
        [t("Type to filter list"), "filter"]
      );
    } else {
      const details = containerEl.createEl("details", { cls: "assistant-module-frame" });
      details.open = true;
      details.createEl("summary", { cls: "assistant-settings-section-header", text: t("Plugins") });
      this.showList(details.createDiv());
    }
  }
  showList(pluginsContent) {
    this.filterMethod = void 0;
    this.filterString = void 0;
    const filterContainer = pluginsContent.createDiv();
    const filterLabel = filterContainer.createSpan({ text: t("Filter by: ") });
    filterLabel.style.marginRight = "10px";
    this.addFilterButton(filterContainer, t("All"));
    Object.keys(LoadingMethod).forEach(
      (key) => this.addFilterButton(
        filterContainer,
        t(LoadingMethod[key]) || key,
        key
      )
    );
    new import_obsidian10.Setting(pluginsContent).addText(
      (text) => text.setPlaceholder(t("Type to filter list")).onChange((value) => {
        this.filterString = value;
        this.buildPluginList();
      })
    );
    this.pluginListContainer = pluginsContent.createEl("div");
    this.buildPluginList();
  }
  buildPluginList() {
    const list = this.pluginListContainer;
    if (!list)
      return;
    list.empty();
    this.dropdowns = [];
    this.manager.updateManifests();
    this.manager.manifests.forEach((plugin) => {
      const currentValue = this.manager.getPluginStartup(plugin.id);
      if (this.filterMethod && currentValue !== this.filterMethod)
        return;
      if (this.filterString && !plugin.name.toLowerCase().includes(this.filterString.toLowerCase()))
        return;
      new import_obsidian10.Setting(list).setName(plugin.name).addDropdown((dropdown) => {
        this.dropdowns.push(dropdown);
        this.addDelayOptions(dropdown);
        dropdown.setValue(currentValue).onChange(observe(async (value) => {
          if (!isLoadingMethod(value))
            return;
          await this.manager.updatePluginSettings(plugin.id, value);
          await this.manager.setPluginStartup(plugin.id);
        }));
      }).then((setting) => {
        if (this.manager.deviceSettings.showDescriptions) {
          setting.setDesc(plugin.description);
        }
      });
    });
  }
  addDelayOptions(el) {
    const loadingMethodsDisplay = {
      disabled: t("\u26D4 Disable plugin"),
      instant: t("\u26A1 Instant"),
      short: t("\u231A Short delay"),
      long: t("\u{1F4A4} Long delay")
    };
    Object.keys(loadingMethodsDisplay).forEach((key) => {
      el.addOption(key, loadingMethodsDisplay[key]);
    });
  }
  addFilterButton(el, text, value) {
    const link = el.createEl("button", { text });
    link.addClass("lazy-plugin-filter");
    link.style.marginRight = "5px";
    link.onclick = () => {
      this.filterMethod = value;
      this.buildPluginList();
    };
  }
};

// src/snippets/manager.ts
var import_obsidian14 = require("obsidian");

// src/snippets/icons/customIcons.ts
var import_obsidian11 = require("obsidian");
var icons = {
  "art-fill": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14c-.092.064-2 2.083-2 3.5c0 1.494.949 2.448 2 2.5c.906.044 2-.891 2-2.5c0-1.5-1.908-3.436-2-3.5zM9.586 20c.378.378.88.586 1.414.586s1.036-.208 1.414-.586l7-7l-.707-.707L11 4.586L8.707 2.293L7.293 3.707L9.586 6L4 11.586c-.378.378-.586.88-.586 1.414s.208 1.036.586 1.414L9.586 20zM11 7.414L16.586 13H5.414L11 7.414z" fill="currentColor"/></svg>`,
  "art-brush": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2H7c-1.103 0-2 .897-2 2v3c0 1.103.897 2 2 2h11c1.103 0 2-.897 2-2V4c0-1.103-.897-2-2-2zM7 7V4h11l.002 3H7z" fill="currentColor"/><path d="M13 15v-2c0-1.103-.897-2-2-2H4V5c-1.103 0-2 .897-2 2v4c0 1.103.897 2 2 2h7v2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1z" fill="currentColor"/></svg>`,
  "ms-create-file": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><g class="icon-tabler" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4l-2 14.5l-6 2l-6-2L4 4z"/><path d="M8.5 8h7L11 12h4l-.5 3.5l-2.5.75l-2.5-.75l-.1-.5"/></g></svg>`,
  "pantone-line": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><path d="M5.764 8l-.295-.73a1 1 0 0 1 .553-1.302l9.272-3.746a1 1 0 0 1 1.301.552l5.62 13.908a1 1 0 0 1-.553 1.302L12.39 21.73a1 1 0 0 1-1.302-.553L11 20.96V21H7a1 1 0 0 1-1-1v-.27l-3.35-1.353a1 1 0 0 1-.552-1.302L5.764 8zM8 19h2.209L8 13.533V19zm-2-6.244l-1.673 4.141L6 17.608v-4.852zm1.698-5.309l4.87 12.054l7.418-2.997l-4.87-12.053l-7.418 2.996zm2.978 2.033a1 1 0 1 1-.749-1.855a1 1 0 0 1 .75 1.855z" fill="currentColor"/></svg>`,
  "ms-code": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><g fill="none"><path d="M20 21H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2zM4 7v12h16V7H4zm10.707 9.707l-1.413-1.413L15.586 13l-2.293-2.293l1.414-1.414L18.414 13l-3.706 3.706l-.001.001zm-5.414 0L5.586 13l3.707-3.707l1.414 1.414L8.414 13l2.292 2.293l-1.413 1.413v.001z" fill="currentColor"/></g></svg>`,
  "ms-reload": `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><path d="M6 4h15a1 1 0 0 1 1 1v7h-2V6H6v3L1 5l5-4v3zm12 16H3a1 1 0 0 1-1-1v-7h2v6h14v-3l5 4l-5 4v-3z" fill="white"/></svg>`,
  "ms-folder": `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><path fill="white" d="M20 5h-8.586L9.707 3.293A.997.997 0 0 0 9 3H4c-1.103 0-2 .897-2 2v14c0 1.103.897 2 2 2h16c1.103 0 2-.897 2-2V7c0-1.103-.897-2-2-2zM4 19V7h16l.002 12H4z"></path></svg>`,
  "ms-snippet": `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><path d="M7.375 16.781l1.25-1.562L4.601 12l4.024-3.219l-1.25-1.562l-5 4a1 1 0 0 0 0 1.562l5 4zm9.25-9.562l-1.25 1.562L19.399 12l-4.024 3.219l1.25 1.562l5-4a1 1 0 0 0 0-1.562l-5-4zm-1.649-4.003l-4 18l-1.953-.434l4-18z" fill="white"/></svg>`,
  "ms-add": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="white" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><path d="M13 7h-2v4H7v2h4v4h2v-4h4v-2h-4z" fill="white"/><path d="M12 2C6.486 2 2 6.486 2 12s4.486 10 10 10s10-4.486 10-10S17.514 2 12 2zm0 18c-4.411 0-8-3.589-8-8s3.589-8 8-8s8 3.589 8 8s-3.589 8-8 8z" fill="white"/></svg>`,
  "ms-save": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="white" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21h14a2 2 0 0 0 2-2V8a1 1 0 0 0-.29-.71l-4-4A1 1 0 0 0 16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2zm10-2H9v-5h6zM13 7h-2V5h2zM5 5h2v4h8V5h.59L19 8.41V19h-2v-5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v5H5z" fill="white"/></svg>`,
  "ms-delete": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="white" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8h2V6h-4V4a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v2H3v2h2zM9 4h6v2H9zM8 8h9v12H7V8z" fill="white"/><path d="M9 10h2v8H9zm4 0h2v8h-2z" fill="white"/></svg>`,
  "ms-css-file": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="0" stroke-linecap="round" stroke-linejoin="round"><path d="M 6 2 C 4.895 2 4 2.895 4 4 L 4 9 L 3 9 C 1.895 9 1 9.895 1 11 L 1 16 C 1 17.105 1.895 18 3 18 L 4 18 L 4 20 C 4 21.105 4.895 22 6 22 L 18 22 C 19.105 22 20 21.105 20 20 L 20 7.828125 C 20 7.298125 19.789062 6.7890625 19.414062 6.4140625 L 15.585938 2.5859375 C 15.210937 2.2109375 14.701875 2 14.171875 2 L 6 2 z M 6 4 L 14 4 L 14 7 C 14 7.552 14.448 8 15 8 L 18 8 L 18 20 L 6 20 L 6 18 L 15 18 C 16.105 18 17 17.105 17 16 L 17 11 C 17 9.895 16.105 9 15 9 L 6 9 L 6 4 z M 5 11 C 6.105 11 7 11.895 7 13 L 6 13 C 6 12.449 5.551 12 5 12 C 4.449 12 4 12.449 4 13 L 4 14 C 4 14.551 4.449 15 5 15 C 5.551 15 6 14.551 6 14 L 7 14 C 7 15.105 6.105 16 5 16 C 3.895 16 3 15.105 3 14 L 3 13 C 3 11.895 3.895 11 5 11 z M 9.6445312 11.001953 C 11.067531 11.042953 11.154297 12.284859 11.154297 12.505859 L 10.1875 12.505859 C 10.1875 12.402859 10.204906 11.806641 9.6289062 11.806641 C 9.4539062 11.806641 9.0598438 11.884187 9.0898438 12.367188 C 9.1188437 12.808188 9.7035469 13.018406 9.8105469 13.066406 C 10.034547 13.148406 11.141391 13.642391 11.150391 14.650391 C 11.152391 14.864391 11.097062 15.985 9.6640625 16 C 8.1050625 16.017 8 14.675438 8 14.398438 L 8.9746094 14.398438 C 8.9746094 14.545438 8.9870625 15.256172 9.6640625 15.201172 C 10.071063 15.167172 10.159828 14.87425 10.173828 14.65625 C 10.195828 14.29025 9.8465625 14.070578 9.4765625 13.892578 C 8.9565625 13.642578 8.1341406 13.335328 8.1191406 12.361328 C 8.1061406 11.484328 8.7505312 10.976953 9.6445312 11.001953 z M 13.490234 11.001953 C 14.913234 11.042953 15 12.284859 15 12.505859 L 14.03125 12.505859 C 14.03125 12.402859 14.048656 11.806641 13.472656 11.806641 C 13.297656 11.806641 12.905547 11.884187 12.935547 12.367188 C 12.964547 12.808188 13.547297 13.018406 13.654297 13.066406 C 13.878297 13.148406 14.987094 13.642391 14.996094 14.650391 C 14.998094 14.864391 14.942766 15.985 13.509766 16 C 11.950766 16.017 11.845703 14.675437 11.845703 14.398438 L 12.820312 14.398438 C 12.820312 14.545438 12.832766 15.256172 13.509766 15.201172 C 13.916766 15.167172 14.005531 14.87425 14.019531 14.65625 C 14.041531 14.29025 13.692266 14.070578 13.322266 13.892578 C 12.802266 13.642578 11.979844 13.335328 11.964844 12.361328 C 11.951844 11.484328 12.596234 10.976953 13.490234 11.001953 z" fill="currentColor"/></svg>`
};
function addIcons() {
  Object.keys(icons).forEach((key) => {
    (0, import_obsidian11.addIcon)(key, icons[key]);
  });
}

// src/snippets/ui/snippetsMenu.ts
var import_obsidian13 = require("obsidian");

// src/snippets/util/setAttributes.ts
function setAttributes(element, attributes) {
  for (let key in attributes) {
    element.setAttribute(key, attributes[key]);
  }
}

// src/snippets/modal/createSnippetModal.ts
var import_obsidian12 = require("obsidian");
var CreateSnippetModal = class extends import_obsidian12.Modal {
  constructor(app, manager) {
    super(app);
    this.app = app;
    this.manager = manager;
    this.onOpen = () => this.display(true);
  }
  async display(focus) {
    const { contentEl } = this;
    const customCss = this.app.customCss;
    contentEl.empty();
    contentEl.setAttribute("style", "margin-top: 0px");
    const title = document.createElement("h1");
    title.setText(t("Create a CSS Snippet"));
    contentEl.appendChild(title);
    const fileTitleSetting = new import_obsidian12.Setting(contentEl);
    const fileTitleValue = new import_obsidian12.TextComponent(fileTitleSetting.controlEl);
    fileTitleSetting.setName(t("CSS Snippet Title")).setDesc(t("Write the title for this CSS snippet file."));
    const cssStylesSetting = new import_obsidian12.Setting(contentEl);
    cssStylesSetting.settingEl.setAttribute(
      "style",
      "display: grid; grid-template-columns: 1fr;"
    );
    const cssStylesValue = new import_obsidian12.TextAreaComponent(cssStylesSetting.controlEl);
    setAttributes(cssStylesValue.inputEl, {
      style: "margin-top: 12px; width: 100%;  height: 32vh;",
      class: "ms-css-editor"
    });
    cssStylesSetting.setName(t("CSS Snippet Styles")).setDesc(t("Add in styling for this CSS snippet file."));
    cssStylesValue.setValue(this.manager.settings.stylingTemplate);
    const doAdd = async () => {
      let fileName = fileTitleValue.getValue();
      let fileContents = cssStylesValue.getValue();
      let snippetPath = customCss.getSnippetPath(fileName);
      if (fileName) {
        if (!customCss.snippets.includes(fileName)) {
          await this.app.vault.create(
            `${customCss.getSnippetsFolder()}/${fileName}.css`,
            fileContents
          );
          console.log("%c" + t('"{fileName}.css" has been created!').replace("{fileName}", fileName), "color: Violet");
          if (this.manager.settings.snippetEnabledStatus)
            customCss.setCssEnabledStatus(fileName, true);
          if (this.manager.settings.openSnippetFile)
            this.app.openWithDefaultApp(snippetPath);
          customCss.requestLoadSnippets();
          this.close();
        } else
          new import_obsidian12.Notice(t('"{fileName}.css" already exists.').replace("{fileName}", fileName));
      } else
        new import_obsidian12.Notice(t("Missing name for file"));
    };
    const saveButton = new import_obsidian12.ButtonComponent(contentEl).setButtonText(t("Create Snippet")).onClick(doAdd);
    saveButton.buttonEl.addClass("wg-button");
    fileTitleValue.inputEl.focus();
  }
  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
};

// src/snippets/ui/snippetsMenu.ts
function snippetsMenu(app, manager, settings) {
  const windowX = window.innerWidth;
  const windowY = window.innerHeight;
  const menuExists = document.querySelector(".menu.MySnippets-statusbar-menu");
  if (!menuExists) {
    const menu = new import_obsidian13.Menu();
    const menuDom = menu.dom;
    menuDom.addClass("MySnippets-statusbar-menu");
    if (settings.aestheticStyle) {
      menuDom.setAttribute(
        "style",
        "background-color: transparent; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);"
      );
    }
    const customCss = app.customCss;
    const currentSnippets = customCss.snippets;
    const snippetsFolder = customCss.getSnippetsFolder();
    currentSnippets.forEach((snippet) => {
      const snippetPath = customCss.getSnippetPath(snippet);
      menu.addItem((snippetElement) => {
        snippetElement.setTitle(snippet);
        const snippetElementDom = snippetElement.dom;
        const toggleComponent = new import_obsidian13.ToggleComponent(snippetElementDom);
        const buttonComponent = new import_obsidian13.ButtonComponent(snippetElementDom);
        function changeSnippetStatus() {
          const isEnabled = customCss.enabledSnippets.has(snippet);
          customCss.setCssEnabledStatus(snippet, !isEnabled);
        }
        toggleComponent.setValue(customCss.enabledSnippets.has(snippet)).onChange(changeSnippetStatus);
        buttonComponent.setIcon("ms-snippet").setClass("MS-OpenSnippet").setTooltip(t(`Open snippet`)).onClick((e) => {
          app.openWithDefaultApp(snippetPath);
        });
        snippetElement.onClick((e) => {
          e.preventDefault();
          e.stopImmediatePropagation();
        });
      });
    });
    menu.addSeparator();
    menu.addItem((actions) => {
      const enhancedActions = actions;
      enhancedActions.setIcon(null);
      enhancedActions.setTitle(t("Actions"));
      const actionsDom = enhancedActions.dom;
      setAttributes(enhancedActions.titleEl, { style: "font-weight: 700" });
      const reloadButton = new import_obsidian13.ButtonComponent(actionsDom);
      const folderButton = new import_obsidian13.ButtonComponent(actionsDom);
      const addButton = new import_obsidian13.ButtonComponent(actionsDom);
      setAttributes(reloadButton.buttonEl, { style: "margin-right: 3px" });
      setAttributes(addButton.buttonEl, { style: "margin-left: 3px" });
      reloadButton.setIcon("ms-reload").setClass("MySnippetsButton").setClass("MS-Reload").setTooltip(t("Reload snippets")).onClick((e) => {
        customCss.requestLoadSnippets();
        new import_obsidian13.Notice(t("Snippets reloaded"));
      });
      folderButton.setIcon("ms-folder").setClass("MySnippetsButton").setClass("MS-Folder").setTooltip(t("Open snippets folder")).onClick((e) => {
        app.openWithDefaultApp(snippetsFolder);
      });
      addButton.setIcon("ms-add").setClass("MySnippetsButton").setClass("MS-Folder").setTooltip(t("Create new snippet")).onClick((e) => {
        new CreateSnippetModal(app, manager).open();
      });
    });
    menu.showAtPosition({
      x: windowX - 15,
      y: windowY - 37
    });
  }
}

// src/snippets/manager.ts
var SnippetsManager = class {
  constructor(app, plugin) {
    this.isLoaded = false;
    this.statusBarSetupTimer = null;
    this.loadGeneration = 0;
    this.statusBarClickHandler = () => {
      snippetsMenu(this.app, this, this.settings);
    };
    this.app = app;
    this.plugin = plugin;
    this.settings = this.plugin.settings.mySnippets;
  }
  async onload() {
    if (this.isLoaded)
      return;
    this.isLoaded = true;
    const generation = ++this.loadGeneration;
    console.log(t("Loading MySnippets module..."));
    addIcons();
    if (this.app.workspace.layoutReady) {
      this.setupSnippetsStatusBarIcon();
    } else {
      this.app.workspace.onLayoutReady(() => {
        if (generation !== this.loadGeneration)
          return;
        if (!this.isLoaded)
          return;
        this.statusBarSetupTimer = window.setTimeout(() => {
          this.statusBarSetupTimer = null;
          if (generation !== this.loadGeneration)
            return;
          this.setupSnippetsStatusBarIcon();
        }, 0);
      });
    }
  }
  openMenu() {
    if (this.settings.enabled)
      snippetsMenu(this.app, this, this.settings);
  }
  openCreateModal() {
    if (this.settings.enabled)
      new CreateSnippetModal(this.app, this).open();
  }
  onunload() {
    if (!this.isLoaded)
      return;
    this.isLoaded = false;
    this.loadGeneration++;
    console.log(t("Unloading MySnippets module..."));
    if (this.statusBarSetupTimer !== null) {
      window.clearTimeout(this.statusBarSetupTimer);
      this.statusBarSetupTimer = null;
    }
    if (this.statusBarIcon) {
      this.removeStatusBarIcon();
    }
  }
  setupSnippetsStatusBarIcon() {
    if (!this.isLoaded || !this.settings.enabled)
      return;
    if (!this.settings.showStatusBarIcon) {
      if (this.statusBarIcon) {
        this.removeStatusBarIcon();
      }
      return;
    }
    if (this.statusBarIcon)
      return;
    this.statusBarIcon = this.plugin.addStatusBarItem();
    this.statusBarIcon.addClass("MiniSettings-statusbar-button");
    this.statusBarIcon.addClass("mod-clickable");
    setAttributes(this.statusBarIcon, {
      "aria-label": "Configure Snippets",
      "aria-label-position": "top"
    });
    (0, import_obsidian14.setIcon)(this.statusBarIcon, "pantone-line");
    this.statusBarIcon.addEventListener("click", this.statusBarClickHandler);
  }
  updateStatusBar() {
    this.setupSnippetsStatusBarIcon();
  }
  removeStatusBarIcon() {
    if (!this.statusBarIcon)
      return;
    this.statusBarIcon.removeEventListener("click", this.statusBarClickHandler);
    this.statusBarIcon.remove();
    this.statusBarIcon = void 0;
  }
  saveSettings() {
    return this.plugin.saveSettings();
  }
};

// src/snippets/settings-ui.ts
var import_obsidian15 = require("obsidian");
function renderSnippetsSettings(containerEl, manager) {
  const settings = manager.settings;
  fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
    name: "Show Status Bar Icon",
    desc: "Toggle the visibility of the snippets icon in the status bar.",
    control: { type: "toggle" },
    path: "mySnippets.showStatusBarIcon",
    onChanged: () => manager.updateStatusBar()
  });
  if ("field" in containerEl) {
    containerEl.custom(
      "Manage Snippets",
      void 0,
      (row) => renderSnippetsList(row.settingEl.createDiv({ cls: "workspace-native-list" }), manager),
      [t("Scan Snippets"), "scan snippets", "CSS"]
    );
  } else {
    const snippetsSection = containerEl.createEl("details", {
      cls: "assistant-module-frame assistant-settings-subsection"
    });
    snippetsSection.createEl("summary", {
      cls: "assistant-settings-section-header",
      text: t("Manage Snippets")
    });
    renderSnippetsList(snippetsSection.createDiv(), manager);
  }
  fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
    name: "Glass menu effect",
    desc: "Choose to change the background from the secondary background color of your theme to a glass background.",
    control: { type: "toggle" },
    path: "mySnippets.aestheticStyle"
  });
  fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
    name: "Auto open new snippet",
    desc: "Choose whether or not to open CSS snippet files immeditaley after creating them. It will open in your default app.",
    control: { type: "toggle" },
    path: "mySnippets.openSnippetFile"
  });
  fieldsFor(rows(containerEl), settingsOf(manager.plugin)).field({
    name: "Set new snippet status",
    desc: "Choose whether or not to have newly created CSS snippet files toggled on automatically upon creation.",
    control: { type: "toggle" },
    path: "mySnippets.snippetEnabledStatus"
  });
  rows(containerEl).custom(
    "CSS snippet template",
    "Set default CSS styling as a template for new CSS files you choose to create.",
    (stylingTemplateSetting) => {
      stylingTemplateSetting.settingEl.setAttribute("style", "display: grid; grid-template-columns: 1fr;");
      stylingTemplateSetting.setName(t("CSS snippet template")).setDesc(t("Set default CSS styling as a template for new CSS files you choose to create."));
      const stylingTemplateContent = new import_obsidian15.TextAreaComponent(stylingTemplateSetting.controlEl);
      setAttributes(stylingTemplateContent.inputEl, {
        style: "margin-top: 12px; width: 100%;  height: 32vh;",
        class: "ms-css-editor"
      });
      stylingTemplateContent.setValue(settings.stylingTemplate).onChange(observe(async (value) => {
        settings.stylingTemplate = value;
        await manager.saveSettings();
      }));
    }
  );
}
function renderSnippetsList(containerEl, manager) {
  containerEl.empty();
  const app = manager.app;
  const customCss = app.customCss;
  const currentSnippets = customCss.snippets;
  new import_obsidian15.Setting(containerEl).setName(t("Scan Snippets")).setDesc(t("Scan and refresh CSS snippet list")).addButton(
    (button) => button.setButtonText(t("Scan")).onClick(async () => {
      await customCss.requestLoadSnippets();
      renderSnippetsList(containerEl, manager);
    })
  );
  if (currentSnippets.length === 0) {
    containerEl.createEl("p", { text: t("No CSS snippets found.") });
    return;
  }
  currentSnippets.forEach((snippet) => {
    new import_obsidian15.Setting(containerEl).setName(snippet).addToggle((toggle) => {
      toggle.setValue(customCss.enabledSnippets.has(snippet)).onChange((value) => {
        customCss.setCssEnabledStatus(snippet, value);
      });
    });
  });
}

// src/searchable-settings.ts
var import_obsidian16 = require("obsidian");
var Fields = class {
  constructor(tree, path, items, parent) {
    this.tree = tree;
    this.path = path;
    this.items = items;
    this.parent = parent;
  }
  section(key, heading = true) {
    return this.tree.group(this.parent, this.path + "/" + key, heading ? key : void 0);
  }
  onHide(cleanup) {
    this.tree.cleanup.add(cleanup);
  }
  label(key, desc, aliases = []) {
    const name = this.tree.local(key);
    const words = [this.tree.english(key), ...aliases].filter((word) => word && word !== name);
    return {
      id: this.path + "/" + key,
      name,
      desc: desc ? this.tree.local(desc) : void 0,
      aliases: Array.from(new Set(words))
    };
  }
  field(key, desc, control, read, write, aliases, visible, path) {
    const label = this.label(key, desc, aliases);
    const id = label.id;
    this.tree.bind(id, { path, read, write: (value) => write(value) });
    this.items.push({ ...label, control: { ...control, key: id }, visible, searchable: visible });
  }
  custom(key, desc, render, aliases, visible) {
    this.items.push({
      ...this.label(key, desc, aliases),
      render(row) {
        render(row);
      },
      visible,
      searchable: visible
    });
  }
};
var SettingsTree = class {
  constructor(local, english) {
    this.local = local;
    this.english = english;
    this.cleanup = /* @__PURE__ */ new Set();
    this.items = [];
    this.bindings = /* @__PURE__ */ new Map();
  }
  bind(key, binding) {
    if (this.bindings.has(key))
      throw new Error("Duplicate settings control: " + key);
    this.bindings.set(key, binding);
  }
  page(key, parent = this.items) {
    const items = [];
    parent.push({ type: "page", id: key, name: this.local(key), items });
    return items;
  }
  group(parent, id, heading, cls) {
    const items = [];
    parent.push({ type: "group", id, heading: heading && this.local(heading), cls, items });
    return new Fields(this, id, items, parent);
  }
};
var SearchableTab = class extends import_obsidian16.PluginSettingTab {
  constructor(app, owner) {
    super(app, owner);
    this.writer = owner.settingsWriter;
  }
  hide() {
    var _a, _b;
    (_a = this.tree) == null ? void 0 : _a.cleanup.forEach((cleanup) => cleanup());
    void ((_b = this.writer) == null ? void 0 : _b.flush().catch(reportApplyError));
    super.hide();
  }
  getSettingDefinitions() {
    const api = import_obsidian16.PluginSettingTab.prototype;
    if (typeof api.getSettingDefinitions !== "function" || typeof api.update !== "function" || typeof api.refreshDomState !== "function")
      return [];
    this.tree = this.defineSettings();
    return this.tree.items;
  }
  getControlValue(key) {
    var _a, _b;
    return (_b = (_a = this.tree) == null ? void 0 : _a.bindings.get(key)) == null ? void 0 : _b.read();
  }
  async setControlValue(key, value) {
    var _a, _b;
    const binding = (_a = this.tree) == null ? void 0 : _a.bindings.get(key);
    if (((_b = this.writer) == null ? void 0 : _b.isClosed()) || !binding || Object.is(binding.read(), value))
      return;
    try {
      await binding.write(value);
    } catch (error) {
      reportApplyError(error);
    }
  }
  refreshSettings(structure = true) {
    if (!this.tree) {
      this.display();
      return;
    }
    const api = this;
    if (structure)
      api.update();
    else
      api.refreshDomState();
  }
};

// src/sidebar/features/auto-hide.ts
var SidebarSideController = class {
  constructor(side, app, plugin, split, onExpand, onCollapse) {
    this.isHovering = false;
    this.isAutoExpanded = false;
    this.expandTimer = null;
    this.collapseTimer = null;
    // Event Handlers
    this.onMouseEnter = () => {
      this.isHovering = true;
      this.split.containerEl.addClass("hovered");
      this.cancelTimers();
    };
    this.onMouseMove = () => {
      this.split.containerEl.addClass("hovered");
    };
    this.onMouseLeave = (event) => {
      var _a;
      const target = event.relatedTarget;
      if (target && (target.closest(".workspace-tab-header-container-inner") || target.hasClass && target.hasClass("menu") || ((_a = target == null ? void 0 : target.classList) == null ? void 0 : _a.contains("menu")) || (target == null ? void 0 : target.closest(".menu")))) {
        return;
      }
      if (this.isSideEnabled) {
        this.isHovering = false;
        this.split.containerEl.removeClass("hovered");
        if (this.collapseTimer)
          clearTimeout(this.collapseTimer);
        this.collapseTimer = window.setTimeout(() => {
          if (!this.isHovering) {
            this.onCollapse();
          }
          this.collapseTimer = null;
        }, this.settings.sidebarDelay);
      }
    };
    this.side = side;
    this.app = app;
    this.plugin = plugin;
    this.split = split;
    this.onExpand = onExpand;
    this.onCollapse = onCollapse;
  }
  get settings() {
    return this.plugin.settings.mySideBar.autoHide;
  }
  get isSideEnabled() {
    return this.side === "left" ? this.settings.leftSidebar : this.settings.rightSidebar;
  }
  get pixelTrigger() {
    return this.side === "left" ? this.settings.leftSideBarPixelTrigger : this.settings.rightSideBarPixelTrigger;
  }
  expand() {
    if (this.split.collapsed)
      this.isAutoExpanded = true;
    this.split.expand();
    this.isHovering = true;
  }
  collapse() {
    if (this.isAutoExpanded) {
      this.split.collapse();
      this.isAutoExpanded = false;
    }
    this.isHovering = false;
  }
  cancelTimers() {
    if (this.expandTimer) {
      clearTimeout(this.expandTimer);
      this.expandTimer = null;
    }
    if (this.collapseTimer) {
      clearTimeout(this.collapseTimer);
      this.collapseTimer = null;
    }
  }
  cleanup() {
    this.cancelTimers();
    if (this.split && this.split.containerEl) {
      this.split.containerEl.removeClass("hovered");
      this.split.containerEl.removeEventListener("mouseenter", this.onMouseEnter);
      this.split.containerEl.removeEventListener("mousemove", this.onMouseMove);
      this.split.containerEl.removeEventListener("mouseleave", this.onMouseLeave);
    }
  }
  attach() {
    if (this.split && this.split.containerEl) {
      this.split.containerEl.addEventListener("mouseenter", this.onMouseEnter);
      this.split.containerEl.addEventListener("mousemove", this.onMouseMove);
      this.split.containerEl.addEventListener("mouseleave", this.onMouseLeave);
    }
  }
};
var AutoHideFeature = class {
  constructor(app, plugin) {
    this.layoutChangeRef = null;
    this.isLoading = false;
    this.isInitialized = false;
    this.loadGeneration = 0;
    this.resizeObserver = null;
    this.editorWidth = 0;
    this.rafId = null;
    this.app = app;
    this.plugin = plugin;
  }
  get settings() {
    return this.plugin.settings.mySideBar.autoHide;
  }
  onload() {
    if (this.isLoading || this.isInitialized || !this.settings.enabled)
      return;
    this.isLoading = true;
    const generation = ++this.loadGeneration;
    if (this.settings.overlayMode) {
      document.body.classList.add("sidebar-overlay-mode");
    }
    document.body.classList.remove("obsidian-workspace-assistant-overlay-mode");
    document.body.classList.add("open-sidebar-hover-plugin");
    this.updateCSSVariables();
    const runInit = () => {
      if (generation !== this.loadGeneration)
        return;
      if (!this.isLoading)
        return;
      this.init();
    };
    if (this.app.workspace.layoutReady)
      runInit();
    else
      this.app.workspace.onLayoutReady(runInit);
  }
  init() {
    if (this.isInitialized)
      return;
    this.isLoading = false;
    this.isInitialized = true;
    const leftSplit = this.app.workspace.leftSplit;
    const rightSplit = this.app.workspace.rightSplit;
    this.leftRibbon = this.app.workspace.leftRibbon;
    this.leftController = new SidebarSideController(
      "left",
      this.app,
      this.plugin,
      leftSplit,
      () => {
        if (this.settings.syncLeftRight && this.settings.rightSidebar) {
          this.expandBoth();
        } else {
          this.leftController.expand();
        }
      },
      () => {
        if (this.settings.syncLeftRight && this.settings.rightSidebar) {
          this.collapseBoth();
        } else {
          this.leftController.collapse();
        }
      }
    );
    this.rightController = new SidebarSideController(
      "right",
      this.app,
      this.plugin,
      rightSplit,
      () => {
        if (this.settings.syncLeftRight && this.settings.leftSidebar) {
          this.expandBoth();
        } else {
          this.rightController.expand();
        }
      },
      () => {
        if (this.settings.syncLeftRight && this.settings.leftSidebar) {
          this.collapseBoth();
        } else {
          this.rightController.collapse();
        }
      }
    );
    this.leftController.attach();
    this.rightController.attach();
    this.initializeHandlers();
    this.updateEditorDimensions();
    document.addEventListener("mousemove", this.mouseMoveHandler);
    document.addEventListener("mouseleave", this.documentMouseLeaveHandler);
    document.addEventListener("click", this.documentClickHandler);
    this.resizeObserver = new ResizeObserver(() => {
      this.updateEditorDimensions();
    });
    this.resizeObserver.observe(this.app.workspace.containerEl);
    if (this.leftRibbon && this.leftRibbon.containerEl) {
      this.leftRibbon.containerEl.addEventListener("mouseenter", this.leftRibbonMouseEnterHandler);
    }
    this.layoutChangeRef = this.app.workspace.on("layout-change", () => {
      if (this.leftController.split.collapsed)
        this.leftController.isAutoExpanded = false;
      if (this.rightController.split.collapsed)
        this.rightController.isAutoExpanded = false;
    });
  }
  onunload() {
    var _a, _b;
    this.isLoading = false;
    this.loadGeneration++;
    document.body.classList.remove("sidebar-overlay-mode");
    document.body.classList.remove("obsidian-workspace-assistant-overlay-mode");
    document.body.classList.remove("open-sidebar-hover-plugin");
    const styleEl = document.getElementById("obsidian-workspace-assistant-sidebar-variables");
    if (styleEl)
      styleEl.remove();
    if (!this.isInitialized)
      return;
    (_a = this.leftController) == null ? void 0 : _a.cleanup();
    (_b = this.rightController) == null ? void 0 : _b.cleanup();
    document.removeEventListener("mousemove", this.mouseMoveHandler);
    if (this.documentClickHandler)
      document.removeEventListener("click", this.documentClickHandler);
    if (this.documentMouseLeaveHandler)
      document.removeEventListener("mouseleave", this.documentMouseLeaveHandler);
    if (this.leftRibbon && this.leftRibbon.containerEl) {
      this.leftRibbon.containerEl.removeEventListener("mouseenter", this.leftRibbonMouseEnterHandler);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.layoutChangeRef) {
      this.app.workspace.offref(this.layoutChangeRef);
      this.layoutChangeRef = null;
    }
    this.isInitialized = false;
  }
  updateEditorDimensions() {
    if (this.app.workspace.containerEl) {
      this.editorWidth = this.app.workspace.containerEl.clientWidth;
    }
  }
  initializeHandlers() {
    this.documentClickHandler = (e) => {
      const target = e.target;
      if (!this.leftController.split || !this.rightController.split)
        return;
      const leftSplitEl = this.leftController.split.containerEl;
      const rightSplitEl = this.rightController.split.containerEl;
      if (!leftSplitEl.contains(target) && !rightSplitEl.contains(target)) {
        if (!this.leftController.split.collapsed && this.settings.leftSidebar) {
          this.leftController.collapse();
        }
        if (!this.rightController.split.collapsed && this.settings.rightSidebar) {
          this.rightController.collapse();
        }
      }
    };
    this.documentMouseLeaveHandler = (e) => {
      this.leftController.cancelTimers();
      this.leftController.isHovering = false;
      this.rightController.cancelTimers();
      this.rightController.isHovering = false;
    };
    this.leftRibbonMouseEnterHandler = () => {
      if (this.settings.leftSidebar) {
        this.leftController.isHovering = true;
        if (this.leftController.expandTimer)
          clearTimeout(this.leftController.expandTimer);
        this.leftController.expandTimer = window.setTimeout(() => {
          if (this.leftController.isHovering) {
            this.leftController.onExpand();
          }
          this.leftController.expandTimer = null;
        }, this.settings.sidebarExpandDelay);
      }
    };
    this.mouseMoveHandler = (event) => {
      if (this.rafId)
        return;
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        const mouseX = event.clientX;
        const editorWidth = this.editorWidth;
        if (this.settings.rightSidebar && this.rightController.split.collapsed) {
          const inTriggerZone = mouseX >= editorWidth - this.settings.rightSideBarPixelTrigger;
          if (inTriggerZone) {
            if (!this.rightController.isHovering) {
              this.rightController.isHovering = true;
              if (this.rightController.expandTimer)
                clearTimeout(this.rightController.expandTimer);
              this.rightController.expandTimer = window.setTimeout(() => {
                this.rightController.onExpand();
                this.rightController.expandTimer = null;
              }, this.settings.sidebarExpandDelay);
            }
          } else {
            if (this.rightController.isHovering) {
              this.rightController.isHovering = false;
              if (this.rightController.expandTimer) {
                clearTimeout(this.rightController.expandTimer);
                this.rightController.expandTimer = null;
              }
            }
          }
        }
        if (this.settings.leftSidebar && this.leftController.split.collapsed) {
          const inTriggerZone = mouseX <= this.settings.leftSideBarPixelTrigger;
          if (inTriggerZone) {
            if (!this.leftController.isHovering) {
              this.leftController.isHovering = true;
              if (this.leftController.expandTimer)
                clearTimeout(this.leftController.expandTimer);
              this.leftController.expandTimer = window.setTimeout(() => {
                this.leftController.onExpand();
                this.leftController.expandTimer = null;
              }, this.settings.sidebarExpandDelay);
            }
          } else {
            if (this.leftController.isHovering) {
              this.leftController.isHovering = false;
              if (this.leftController.expandTimer) {
                clearTimeout(this.leftController.expandTimer);
                this.leftController.expandTimer = null;
              }
            }
          }
        }
      });
    };
  }
  updateCSSVariables() {
    const styleEl = document.createElement("style");
    styleEl.id = "obsidian-workspace-assistant-sidebar-variables";
    const existingStyle = document.getElementById(styleEl.id);
    if (existingStyle)
      existingStyle.remove();
    styleEl.textContent = `
            :root {
                --sidebar-expand-collapse-speed: ${this.settings.expandCollapseSpeed}ms;
                --sidebar-expand-delay: ${this.settings.sidebarExpandDelay}ms;
                --left-sidebar-max-width: ${this.settings.leftSidebarMaxWidth}px;
                --right-sidebar-max-width: ${this.settings.rightSidebarMaxWidth}px;
            }
        `;
    document.head.appendChild(styleEl);
  }
  expandBoth() {
    this.rightController.expand();
    this.leftController.expand();
  }
  collapseBoth() {
    this.rightController.collapse();
    this.leftController.collapse();
  }
};

// src/sidebar/features/ribbon.ts
var import_obsidian18 = require("obsidian");

// src/utils/icon.ts
var import_obsidian17 = require("obsidian");
var SVG_TAGS = /* @__PURE__ */ new Set([
  "svg",
  "g",
  "path",
  "circle",
  "rect",
  "line",
  "polyline",
  "polygon",
  "ellipse",
  "defs",
  "clipPath",
  "mask",
  "linearGradient",
  "radialGradient",
  "stop",
  "title",
  "desc"
]);
var SVG_ATTRS = /* @__PURE__ */ new Set([
  "aria-hidden",
  "aria-label",
  "class",
  "clip-path",
  "cx",
  "cy",
  "d",
  "fill",
  "fill-rule",
  "height",
  "id",
  "mask",
  "opacity",
  "points",
  "r",
  "rx",
  "ry",
  "stroke",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-width",
  "style",
  "transform",
  "viewBox",
  "width",
  "x",
  "x1",
  "x2",
  "y",
  "y1",
  "y2"
]);
var DANGEROUS_VALUE = /(javascript:|data:text\/html|vbscript:)/i;
var EXTERNAL_URL_VALUE = /url\(\s*['"]?(?!#)/i;
function clearElement(el) {
  while (el.firstChild)
    el.removeChild(el.firstChild);
}
function isSvgMarkup(value) {
  const trimmed = value.trim();
  return trimmed.startsWith("<svg") || trimmed.includes("xmlns=");
}
function sanitizeStyle(value) {
  return value.split(";").map((item) => item.trim()).filter((item) => item && !DANGEROUS_VALUE.test(item) && !/url\s*\(/i.test(item)).join("; ");
}
function sanitizeElement(el) {
  const tag = el.tagName.toLowerCase();
  if (!SVG_TAGS.has(tag))
    return false;
  Array.from(el.attributes).forEach((attr) => {
    const name = attr.name;
    const lower = name.toLowerCase();
    const value = attr.value;
    if (lower.startsWith("on") || DANGEROUS_VALUE.test(value) || EXTERNAL_URL_VALUE.test(value) || !SVG_ATTRS.has(name)) {
      el.removeAttribute(name);
      return;
    }
    if (lower === "style") {
      const sanitized = sanitizeStyle(value);
      if (sanitized)
        el.setAttribute(name, sanitized);
      else
        el.removeAttribute(name);
    }
  });
  Array.from(el.children).forEach((child) => {
    if (!sanitizeElement(child))
      child.remove();
  });
  return true;
}
function sanitizeSvgIcon(value) {
  if (!value)
    return void 0;
  const trimmed = value.trim();
  if (!isSvgMarkup(trimmed))
    return void 0;
  const template = document.createElement("template");
  template.innerHTML = trimmed;
  const svg = template.content.firstElementChild;
  if (!svg || svg.tagName.toLowerCase() !== "svg")
    return void 0;
  if (!sanitizeElement(svg))
    return void 0;
  return svg.outerHTML;
}
function appendSanitizedSvg(target, svgMarkup) {
  const sanitized = sanitizeSvgIcon(svgMarkup);
  if (!sanitized)
    return false;
  const template = document.createElement("template");
  template.innerHTML = sanitized;
  const svg = template.content.firstElementChild;
  if (!svg)
    return false;
  target.appendChild(svg);
  return true;
}
function renderIconLike(target, icon, fallbackIcon = "box") {
  clearElement(target);
  if (!icon) {
    (0, import_obsidian17.setIcon)(target, fallbackIcon);
    return;
  }
  const trimmed = icon.trim();
  if (isSvgMarkup(trimmed)) {
    if (appendSanitizedSvg(target, trimmed))
      return;
    (0, import_obsidian17.setIcon)(target, fallbackIcon);
    return;
  }
  if (!trimmed.includes("<") && !trimmed.includes(">")) {
    (0, import_obsidian17.setIcon)(target, trimmed);
    return;
  }
  (0, import_obsidian17.setIcon)(target, fallbackIcon);
}
function getElementSvgIcon(el) {
  const svg = el.querySelector("svg");
  return svg ? sanitizeSvgIcon(svg.outerHTML) : void 0;
}

// src/sidebar/features/ribbon.ts
var RibbonFeature = class {
  constructor(app, plugin) {
    this.ribbonActions = null;
    this.ribbonSettings = null;
    this.observer = null;
    // Debounce timer for observer
    this.observerTimer = null;
    this.initTimer = null;
    this.isInternalChange = false;
    this.isLoaded = false;
    this.loadGeneration = 0;
    this.originalPlacements = /* @__PURE__ */ new Map();
    this.app = app;
    this.plugin = plugin;
  }
  get settings() {
    if (!this.plugin.settings.mySideBar.ribbon) {
      this.plugin.settings.mySideBar.ribbon = {
        ...DEFAULT_MY_SIDEBAR_SETTINGS.ribbon,
        elements: {}
      };
    }
    return this.plugin.settings.mySideBar.ribbon;
  }
  async onload() {
    if (this.isLoaded || !this.settings.enabled)
      return;
    this.isLoaded = true;
    const generation = ++this.loadGeneration;
    const runInit = () => {
      if (generation !== this.loadGeneration)
        return;
      if (!this.isLoaded)
        return;
      this.init();
    };
    if (this.app.workspace.layoutReady)
      runInit();
    else
      this.app.workspace.onLayoutReady(runInit);
  }
  onunload() {
    var _a;
    this.isLoaded = false;
    this.loadGeneration++;
    if (this.initTimer !== null) {
      window.clearTimeout(this.initTimer);
      this.initTimer = null;
    }
    if (this.observerTimer !== null) {
      window.clearTimeout(this.observerTimer);
      this.observerTimer = null;
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    const resetEl = (el) => {
      el.style.removeProperty("order");
      el.style.removeProperty("display");
      el.removeClass("assistant-ribbon-hidden");
    };
    (_a = this.ribbonActions) == null ? void 0 : _a.removeClass("assistant-ribbon-loading");
    if (this.ribbonActions)
      Array.from(this.ribbonActions.children).forEach((el) => resetEl(el));
    if (this.ribbonSettings)
      Array.from(this.ribbonSettings.children).forEach((el) => resetEl(el));
    this.restoreOriginalPlacements();
    this.ribbonActions = null;
    this.ribbonSettings = null;
  }
  init() {
    var _a;
    if (!this.isLoaded)
      return;
    if (this.initTimer !== null || this.observer !== null)
      return;
    const ribbon = document.querySelector(".workspace-ribbon.mod-left");
    if (!ribbon)
      return;
    this.ribbonActions = ribbon.querySelector(".side-dock-actions");
    this.ribbonSettings = ribbon.querySelector(".side-dock-settings");
    if (!this.ribbonActions && !this.ribbonSettings)
      return;
    (_a = this.ribbonActions) == null ? void 0 : _a.addClass("assistant-ribbon-loading");
    const configuredDelay = this.plugin.settings.mySideBar.ribbon.ribbonDisplayDelay || 1e3;
    let delayMs = configuredDelay;
    if (this.plugin.settings.myPlugins.enabled) {
      const deviceSettings = this.plugin.settings.myPlugins.dualConfigs && import_obsidian18.Platform.isMobile ? this.plugin.settings.myPlugins.mobile || this.plugin.settings.myPlugins.desktop : this.plugin.settings.myPlugins.desktop;
      const maxDelay = Math.max(deviceSettings.shortDelaySeconds, deviceSettings.longDelaySeconds);
      delayMs = maxDelay * 1e3 + configuredDelay;
    } else {
      delayMs = configuredDelay;
    }
    this.initTimer = window.setTimeout(async () => {
      var _a2;
      this.initTimer = null;
      if (!this.isLoaded)
        return;
      await this.processRibbon();
      if (!this.isLoaded)
        return;
      (_a2 = this.ribbonActions) == null ? void 0 : _a2.removeClass("assistant-ribbon-loading");
      this.observer = new MutationObserver((mutations) => {
        if (this.isInternalChange)
          return;
        let shouldUpdate = false;
        for (const mutation of mutations) {
          if (mutation.type === "childList") {
            shouldUpdate = true;
            break;
          }
        }
        if (shouldUpdate) {
          this.scheduleProcess();
        }
      });
      if (!this.isLoaded)
        return;
      if (this.ribbonActions)
        this.observer.observe(this.ribbonActions, { childList: true });
      if (this.ribbonSettings)
        this.observer.observe(this.ribbonSettings, { childList: true });
    }, delayMs);
  }
  scheduleProcess() {
    if (!this.isLoaded)
      return;
    if (this.observerTimer !== null) {
      window.clearTimeout(this.observerTimer);
    }
    this.observerTimer = window.setTimeout(() => {
      if (!this.isLoaded)
        return;
      void this.processRibbon().catch((e) => console.error("Assistant: Failed to process ribbon", e));
      this.observerTimer = null;
    }, 200);
  }
  async processRibbon() {
    if (!this.isLoaded || !this.ribbonActions && !this.ribbonSettings)
      return;
    const actionsChildren = this.ribbonActions ? Array.from(this.ribbonActions.children) : [];
    const settingsChildren = this.ribbonSettings ? Array.from(this.ribbonSettings.children) : [];
    const domElementsMap = /* @__PURE__ */ new Map();
    actionsChildren.forEach((el) => {
      const ariaLabel = el.getAttribute("aria-label");
      if (ariaLabel && !el.classList.contains("assistant-ghost")) {
        domElementsMap.set(ariaLabel, el);
      }
    });
    settingsChildren.forEach((el) => {
      const ariaLabel = el.getAttribute("aria-label");
      if (ariaLabel && !el.classList.contains("assistant-ghost")) {
        domElementsMap.set(ariaLabel, el);
      }
    });
    const settingsElements = this.settings.elements;
    let maxOrder = 0;
    Object.values(settingsElements).forEach((el) => {
      if (el.order > maxOrder)
        maxOrder = el.order;
    });
    let changed = false;
    for (const [id, el] of domElementsMap.entries()) {
      if (!settingsElements[id]) {
        maxOrder++;
        const newEl = {
          id,
          name: id,
          visible: true,
          order: maxOrder,
          icon: getElementSvgIcon(el)
        };
        settingsElements[id] = newEl;
        changed = true;
      } else {
        const icon = getElementSvgIcon(el);
        if (icon && settingsElements[id].icon !== icon) {
          settingsElements[id].icon = icon;
          changed = true;
        }
      }
    }
    this.isInternalChange = true;
    try {
      const sortedIDs = Object.keys(settingsElements).sort((a, b) => settingsElements[a].order - settingsElements[b].order);
      for (const id of sortedIDs) {
        const setting = settingsElements[id];
        const el = domElementsMap.get(id);
        if (el) {
          if (setting.visible) {
            el.style.setProperty("display", "flex", "important");
            el.removeClass("assistant-ribbon-hidden");
          } else {
            el.style.setProperty("display", "none", "important");
            el.addClass("assistant-ribbon-hidden");
          }
          if (this.ribbonActions) {
            this.rememberPlacement(el);
            this.ribbonActions.appendChild(el);
          }
        }
      }
    } finally {
      this.isInternalChange = false;
    }
    if (changed) {
      await this.plugin.saveSettings();
    }
  }
  async toggleVisibility(id) {
    if (this.settings.elements[id]) {
      this.settings.elements[id].visible = !this.settings.elements[id].visible;
      await this.plugin.saveSettings();
      await this.processRibbon();
    }
  }
  async saveOrder(newOrder) {
    newOrder.forEach((id, index) => {
      if (this.settings.elements[id]) {
        this.settings.elements[id].order = index;
      }
    });
    await this.plugin.saveSettings();
    await this.processRibbon();
  }
  refreshAfterSoftStartup() {
    if (!this.isLoaded)
      return;
    if (this.initTimer !== null)
      return;
    if (!this.ribbonActions && !this.ribbonSettings)
      this.init();
    else
      this.scheduleProcess();
  }
  rememberPlacement(el) {
    if (this.originalPlacements.has(el) || !el.parentElement)
      return;
    const parent = el.parentElement;
    const marker = document.createComment("obsidian-workspace-assistant-ribbon-placement");
    parent.insertBefore(marker, el);
    this.originalPlacements.set(el, {
      parent,
      nextSibling: el.nextSibling,
      marker
    });
  }
  restoreOriginalPlacements() {
    this.originalPlacements.forEach((placement, el) => {
      var _a;
      if (!el.isConnected) {
        placement.marker.remove();
        return;
      }
      if (placement.marker.parentNode) {
        placement.marker.parentNode.insertBefore(el, placement.marker);
        placement.marker.remove();
        return;
      }
      if (!placement.parent.isConnected || !el.isConnected)
        return;
      const nextSibling = ((_a = placement.nextSibling) == null ? void 0 : _a.parentNode) === placement.parent ? placement.nextSibling : null;
      placement.parent.insertBefore(el, nextSibling);
    });
    this.originalPlacements.clear();
  }
};

// src/sidebar/features/tabs.ts
var import_obsidian19 = require("obsidian");
var IGNORED_VIEW_ICONS = /* @__PURE__ */ new Set([
  "",
  "help",
  "help-circle",
  "lucide-help-circle",
  "circle-help",
  "lucide-circle-help",
  "alert-triangle",
  "lucide-alert-triangle",
  "file-question",
  "lucide-file-question",
  "ghost",
  "lucide-ghost"
]);
function getSidebarTabIcon(leaf) {
  const view = leaf.view;
  const icon = typeof view.getIcon === "function" ? view.getIcon() : view.icon;
  if (typeof icon !== "string")
    return void 0;
  const normalizedIcon = icon.trim();
  if (!normalizedIcon || IGNORED_VIEW_ICONS.has(normalizedIcon))
    return void 0;
  return normalizedIcon;
}
var SidebarTabsFeature = class {
  constructor(app, plugin, onLayoutApplied, available = () => true) {
    this.available = available;
    this.scanTimer = null;
    this.isLoaded = false;
    this.refreshTimer = null;
    this.isRefreshing = false;
    this.refreshRequestId = 0;
    this.appliedRefreshId = 0;
    this.loadGeneration = 0;
    this.app = app;
    this.plugin = plugin;
    this.onLayoutApplied = onLayoutApplied;
  }
  async onload() {
    var _a;
    if (this.isLoaded || !((_a = this.plugin.settings.mySideBar.tabs) == null ? void 0 : _a.enabled))
      return;
    this.isLoaded = true;
    const generation = ++this.loadGeneration;
    const scheduleScan = () => {
      if (generation !== this.loadGeneration)
        return;
      if (!this.isLoaded)
        return;
      if (this.scanTimer !== null)
        return;
      this.scanTimer = window.setTimeout(() => {
        if (generation !== this.loadGeneration)
          return;
        if (!this.isLoaded)
          return;
        void this.scanAndApply({ preserveHidden: true }).catch((e) => console.error("Assistant: Failed to scan sidebar tabs", e));
        this.scanTimer = null;
      }, 1e3);
    };
    if (this.app.workspace.layoutReady)
      scheduleScan();
    else
      this.app.workspace.onLayoutReady(scheduleScan);
  }
  async scanAndApply(options = {}) {
    if (!this.isLoaded || !this.plugin.settings.mySideBar.tabs.enabled)
      return;
    await this.scan(options);
    if (!this.isLoaded || !this.plugin.settings.mySideBar.tabs.enabled)
      return;
    await this.applyLayout();
  }
  async scan(options = {}) {
    const settings = this.plugin.settings.mySideBar.tabs;
    let changed = false;
    let order = 0;
    const slaveIds = new Set((settings.bindings || []).map((binding) => binding.slaveId));
    const processSplit = (split, side) => {
      if (!split)
        return;
      this.iterateLeavesInSplit(split, (leaf) => {
        const viewType = leaf.view.getViewType();
        if (leaf.view.containerEl.dataset.assistantContextualSlave === "true")
          return;
        const icon = getSidebarTabIcon(leaf);
        if (slaveIds.has(viewType)) {
          if (!settings.elements[viewType]) {
            settings.elements[viewType] = {
              id: viewType,
              side,
              visible: false,
              order,
              icon
            };
            changed = true;
          } else if (icon && settings.elements[viewType].icon !== icon) {
            settings.elements[viewType].icon = icon;
            changed = true;
          }
          return;
        }
        if (!settings.elements[viewType]) {
          settings.elements[viewType] = {
            id: viewType,
            side,
            visible: true,
            order,
            icon
          };
          changed = true;
        } else {
          const element = settings.elements[viewType];
          if (options.preserveHidden && !element.visible) {
            if (icon && element.icon !== icon) {
              element.icon = icon;
              changed = true;
            }
            return;
          }
          if (element.side !== side) {
            element.side = side;
            changed = true;
          }
          if (!element.visible) {
            element.visible = true;
            changed = true;
          }
          if (element.order !== order) {
            element.order = order;
            changed = true;
          }
          if (icon && element.icon !== icon) {
            element.icon = icon;
            changed = true;
          }
        }
        order++;
      });
    };
    processSplit(this.app.workspace.leftSplit, "left");
    processSplit(this.app.workspace.rightSplit, "right");
    for (const binding of settings.bindings || []) {
      const master = settings.elements[binding.masterId];
      const slave = settings.elements[binding.slaveId];
      if (!master || !slave)
        continue;
      if (slave.visible) {
        slave.visible = false;
        changed = true;
      }
      if (slave.side !== master.side) {
        slave.side = master.side;
        changed = true;
      }
      if (slave.order !== master.order + 0.01) {
        slave.order = master.order + 0.01;
        changed = true;
      }
    }
    if (changed) {
      await this.plugin.saveSettings();
    }
    return settings.elements;
  }
  async applyLayout() {
    var _a, _b;
    const settings = this.plugin.settings.mySideBar.tabs;
    if (!this.isLoaded || !settings.enabled)
      return;
    const elements = Object.values(settings.elements).filter((element) => this.available(element.id));
    const leftItems = elements.filter((e) => e.side === "left" && e.visible).sort((a, b) => a.order - b.order);
    const rightItems = elements.filter((e) => e.side === "right" && e.visible).sort((a, b) => a.order - b.order);
    const getSplitIds = (split) => {
      if (!split)
        return [];
      const ids = [];
      this.iterateLeavesInSplit(split, (leaf) => {
        if (leaf.view.containerEl.dataset.assistantContextualSlave === "true")
          return;
        ids.push(leaf.view.getViewType());
      });
      return ids;
    };
    const currentLeft = getSplitIds(this.app.workspace.leftSplit);
    const currentRight = getSplitIds(this.app.workspace.rightSplit);
    const targetLeftIds = leftItems.map((e) => e.id);
    const targetRightIds = rightItems.map((e) => e.id);
    const isLeftMatch = JSON.stringify(currentLeft) === JSON.stringify(targetLeftIds);
    const isRightMatch = JSON.stringify(currentRight) === JSON.stringify(targetRightIds);
    if (isLeftMatch && isRightMatch) {
      await ((_a = this.onLayoutApplied) == null ? void 0 : _a.call(this));
      return;
    }
    const viewStates = {};
    const leavesToDetach = [];
    const processSide = (split, isMatch) => {
      if (isMatch)
        return;
      if (!split)
        return;
      this.iterateLeavesInSplit(split, (leaf) => {
        const type = leaf.view.getViewType();
        if (settings.elements[type]) {
          viewStates[type] = leaf.getViewState();
          leavesToDetach.push(leaf);
        }
      });
    };
    processSide(this.app.workspace.leftSplit, isLeftMatch);
    processSide(this.app.workspace.rightSplit, isRightMatch);
    if (!this.isLoaded || !settings.enabled)
      return;
    leavesToDetach.forEach((leaf) => leaf.detach());
    if (!this.isLoaded || !settings.enabled)
      return;
    if (!isLeftMatch)
      await this.openInSplit(leftItems, "left", viewStates);
    if (!this.isLoaded || !settings.enabled)
      return;
    if (!isRightMatch)
      await this.openInSplit(rightItems, "right", viewStates);
    if (!this.isLoaded || !settings.enabled)
      return;
    await ((_b = this.onLayoutApplied) == null ? void 0 : _b.call(this));
  }
  async openInSplit(items, side, viewStates) {
    for (const item of items) {
      if (!this.isLoaded || !this.plugin.settings.mySideBar.tabs.enabled)
        return;
      if (!this.available(item.id))
        continue;
      const leaf = side === "left" ? this.app.workspace.getLeftLeaf(false) : this.app.workspace.getRightLeaf(false);
      if (!leaf) {
        console.error(`Assistant: Failed to create ${side} sidebar leaf for ${item.id}`);
        continue;
      }
      let state = viewStates[item.id];
      if (!state) {
        state = { type: item.id };
      }
      try {
        await leaf.setViewState(state);
        if (!this.isLoaded || !this.plugin.settings.mySideBar.tabs.enabled) {
          leaf.detach();
          return;
        }
      } catch (e) {
        console.error(`Assistant: Failed to restore tab ${item.id}`, e);
        leaf.detach();
      }
    }
  }
  // Helper to toggle side or visibility
  async updateTab(id, updates) {
    const settings = this.plugin.settings.mySideBar.tabs;
    if (settings.elements[id]) {
      const oldSide = settings.elements[id].side;
      Object.assign(settings.elements[id], updates);
      if (updates.side && updates.side !== oldSide && settings.bindings) {
        const initialLength = settings.bindings.length;
        settings.bindings = settings.bindings.filter((b) => {
          var _a, _b;
          if (b.masterId === id || b.slaveId === id) {
            const masterSide = (_a = settings.elements[b.masterId]) == null ? void 0 : _a.side;
            const slaveSide = (_b = settings.elements[b.slaveId]) == null ? void 0 : _b.side;
            return masterSide === slaveSide;
          }
          return true;
        });
        if (settings.bindings.length < initialLength) {
          new import_obsidian19.Notice(t("Binding Removed"));
        }
      }
      await this.plugin.saveSettings();
      await this.applyLayout();
    }
  }
  onunload() {
    this.isLoaded = false;
    this.loadGeneration++;
    if (this.scanTimer) {
      window.clearTimeout(this.scanTimer);
      this.scanTimer = null;
    }
    if (this.refreshTimer !== null) {
      window.clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.isRefreshing = false;
    this.refreshRequestId = 0;
    this.appliedRefreshId = 0;
  }
  refreshAfterSoftStartup() {
    if (!this.isLoaded || !this.plugin.settings.mySideBar.tabs.enabled)
      return;
    this.refreshRequestId++;
    if (this.isRefreshing) {
      return;
    }
    if (this.refreshTimer !== null) {
      window.clearTimeout(this.refreshTimer);
    }
    this.refreshTimer = window.setTimeout(() => {
      this.refreshTimer = null;
      void this.runSoftStartupRefresh().catch((e) => console.error("Assistant: Failed to refresh sidebar tabs", e));
    }, 250);
  }
  async runSoftStartupRefresh() {
    if (!this.isLoaded || !this.plugin.settings.mySideBar.tabs.enabled)
      return;
    if (this.isRefreshing) {
      return;
    }
    this.isRefreshing = true;
    try {
      while (this.appliedRefreshId < this.refreshRequestId && this.isLoaded && this.plugin.settings.mySideBar.tabs.enabled) {
        this.appliedRefreshId = this.refreshRequestId;
        await this.scanAndApply({ preserveHidden: true });
      }
    } finally {
      this.isRefreshing = false;
      if (this.appliedRefreshId < this.refreshRequestId && this.isLoaded && this.plugin.settings.mySideBar.tabs.enabled) {
        void this.runSoftStartupRefresh().catch((e) => console.error("Assistant: Failed to refresh sidebar tabs", e));
      }
    }
  }
  iterateLeavesInSplit(split, callback) {
    const visit = (item) => {
      var _a;
      const maybeLeaf = item;
      if (maybeLeaf.view && typeof maybeLeaf.view.getViewType === "function") {
        callback(maybeLeaf);
        return;
      }
      const parent = item;
      (_a = parent.children) == null ? void 0 : _a.forEach((child) => visit(child));
    };
    visit(split);
  }
};

// src/sidebar/features/contextual-split.ts
var import_obsidian20 = require("obsidian");
var ContextualSplitFeature = class {
  constructor(app, plugin, available = () => true) {
    this.available = available;
    // Store original visual states of master tabs: { "side-viewType": { icon: string, title: string } }
    // Key format: "left-viewType" or "right-viewType" to support same viewType on both sidebars
    this.originalStates = /* @__PURE__ */ new Map();
    // Support independent active splits for left and right sidebars
    this.activeBindings = /* @__PURE__ */ new Map();
    this.sideOperationQueues = /* @__PURE__ */ new Map();
    this.reconciliationQueued = /* @__PURE__ */ new Set();
    this.pendingSlaveLeaves = /* @__PURE__ */ new Map();
    this.preferredMasterLeaves = /* @__PURE__ */ new Map();
    this.listeners = [];
    this.observer = null;
    this.isLoaded = false;
    this.loadGeneration = 0;
    this.app = app;
    this.plugin = plugin;
  }
  onload() {
    if (this.isLoaded)
      return;
    this.isLoaded = true;
    const generation = ++this.loadGeneration;
    this.observer = new MutationObserver((0, import_obsidian20.debounce)(() => {
      if (!this.isLoaded)
        return;
      this.applyAllMasquerades();
    }, 50));
    const runInit = () => {
      var _a, _b;
      if (generation !== this.loadGeneration)
        return;
      if (!this.isLoaded)
        return;
      this.cleanOrphans();
      const leftSplit = this.app.workspace.leftSplit;
      const rightSplit = this.app.workspace.rightSplit;
      if (leftSplit && leftSplit.containerEl) {
        (_a = this.observer) == null ? void 0 : _a.observe(leftSplit.containerEl, { childList: true, subtree: true });
      }
      if (rightSplit && rightSplit.containerEl) {
        (_b = this.observer) == null ? void 0 : _b.observe(rightSplit.containerEl, { childList: true, subtree: true });
      }
      this.applyAllMasquerades();
      void this.checkActiveBindingValidity();
    };
    if (this.app.workspace.layoutReady) {
      runInit();
    } else {
      this.app.workspace.onLayoutReady(() => {
        runInit();
      });
    }
    this.listeners.push(
      this.app.workspace.on("layout-change", (0, import_obsidian20.debounce)(() => {
        if (!this.isLoaded)
          return;
        this.applyAllMasquerades();
        void this.checkActiveBindingValidity();
      }, 200))
    );
    this.listeners.push(
      this.app.workspace.on("resize", (0, import_obsidian20.debounce)(() => {
        if (!this.isLoaded)
          return;
        this.saveSplitState();
      }, 500))
    );
    this.listeners.push(
      this.app.workspace.on("active-leaf-change", (0, import_obsidian20.debounce)((leaf) => {
        if (this.isLoaded && leaf)
          void this.handleActiveLeaf(leaf);
      }, 50, true))
    );
  }
  onunload() {
    this.isLoaded = false;
    this.loadGeneration++;
    this.reconciliationQueued.clear();
    this.sideOperationQueues.clear();
    this.preferredMasterLeaves.clear();
    this.listeners.forEach((ref) => this.app.workspace.offref(ref));
    this.listeners = [];
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.pendingSlaveLeaves.forEach((leaf) => {
      this.removeHiddenHeader(leaf);
      leaf.detach();
    });
    this.pendingSlaveLeaves.clear();
    this.activeBindings.forEach((binding, side) => {
      this.cleanupSplit(binding, side);
    });
    this.activeBindings.clear();
    this.cleanOrphans();
    const bindings = this.plugin.settings.mySideBar.tabs.bindings || [];
    bindings.forEach((b) => {
      const masterLeaves = this.findLeavesByType(b.masterId);
      masterLeaves.forEach((l) => this.restoreVisuals(l, b.masterId));
    });
  }
  cleanOrphans() {
    const removeOrphans = (split) => {
      if (!split)
        return;
      const toDetach = [];
      this.iterateLeavesInSplit(split, (leaf) => {
        if (leaf.view.containerEl.dataset.assistantContextualSlave === "true") {
          toDetach.push(leaf);
        }
      });
      toDetach.forEach((l) => {
        this.removeHiddenHeader(l);
        l.detach();
      });
    };
    removeOrphans(this.app.workspace.leftSplit);
    removeOrphans(this.app.workspace.rightSplit);
  }
  canDisplay(binding) {
    return this.available(binding.masterId) && this.available(binding.slaveId);
  }
  applyAllMasquerades() {
    const bindings = this.plugin.settings.mySideBar.tabs.bindings || [];
    bindings.forEach((b) => {
      const masterLeaves = this.findLeavesByType(b.masterId);
      masterLeaves.forEach((leaf) => {
        if (this.canDisplay(b))
          this.applyVisualOverride(leaf, b);
        else
          this.restoreVisuals(leaf, b.masterId);
      });
    });
  }
  /**
   * Get a unique state key for a leaf that includes its sidebar side
   * This prevents conflicts when the same viewType exists on both sidebars
   */
  getStateKey(leaf) {
    const viewType = leaf.view.getViewType();
    const side = this.getLeafSide(leaf);
    return `${side}-${viewType}`;
  }
  /**
   * Determine which sidebar a leaf belongs to using DOM traversal
   */
  getLeafSide(leaf) {
    var _a;
    const container = (_a = leaf.view) == null ? void 0 : _a.containerEl;
    if (!container)
      return "unknown";
    if (container.closest(".mod-left-split"))
      return "left";
    if (container.closest(".mod-right-split"))
      return "right";
    return "unknown";
  }
  async handleActiveLeaf(leaf) {
    var _a;
    if (!((_a = this.plugin.settings.mySideBar.tabs) == null ? void 0 : _a.enabled))
      return;
    const side = this.getLeafSide(leaf);
    if (side === "unknown")
      return;
    const viewType = leaf.view.getViewType();
    const binding = (this.plugin.settings.mySideBar.tabs.bindings || []).find((candidate) => candidate.masterId === viewType && this.canDisplay(candidate));
    if (binding) {
      this.preferredMasterLeaves.set(side, { binding, leaf });
    } else if (leaf.view.containerEl.dataset.assistantContextualSlave !== "true" && this.pendingSlaveLeaves.get(side) !== leaf) {
      this.preferredMasterLeaves.delete(side);
    }
    await this.requestSideReconciliation(side);
  }
  async checkActiveBindingValidity() {
    var _a;
    if (!this.isLoaded || !((_a = this.plugin.settings.mySideBar.tabs) == null ? void 0 : _a.enabled))
      return;
    await Promise.all([
      this.requestSideReconciliation("left"),
      this.requestSideReconciliation("right")
    ]);
  }
  requestSideReconciliation(side) {
    var _a;
    if (!this.isLoaded || !((_a = this.plugin.settings.mySideBar.tabs) == null ? void 0 : _a.enabled)) {
      return Promise.resolve();
    }
    if (this.reconciliationQueued.has(side)) {
      return this.sideOperationQueues.get(side) || Promise.resolve();
    }
    this.reconciliationQueued.add(side);
    return this.enqueueSideOperation(side, async (generation) => {
      this.reconciliationQueued.delete(side);
      await this.reconcileSide(side, generation);
    });
  }
  enqueueSideOperation(side, operation) {
    const generation = this.loadGeneration;
    const previous = this.sideOperationQueues.get(side) || Promise.resolve();
    const run = previous.catch((e) => console.error(`Assistant: Contextual split ${side} operation failed`, e)).then(async () => {
      if (!this.isLoaded || generation !== this.loadGeneration)
        return;
      await operation(generation);
    }).catch((e) => console.error(`Assistant: Contextual split ${side} operation failed`, e));
    this.sideOperationQueues.set(side, run);
    const clearQueue = () => {
      if (this.sideOperationQueues.get(side) === run) {
        this.sideOperationQueues.delete(side);
      }
    };
    void run.then(clearQueue, clearQueue);
    return run;
  }
  async reconcileSide(side, generation) {
    var _a;
    if (!this.isLoaded || generation !== this.loadGeneration)
      return;
    const desired = this.findVisibleBinding(side);
    const current = this.activeBindings.get(side);
    if (!desired) {
      if (current) {
        await this.cleanupSplit(current, side);
        if (this.bindingsMatch(this.activeBindings.get(side), current)) {
          this.activeBindings.delete(side);
        }
      }
      this.cleanupOrphanSlavesOnSide(side);
      return;
    }
    if (current && !this.bindingsMatch(current, desired.binding)) {
      await this.cleanupSplit(current, side);
      if (this.bindingsMatch(this.activeBindings.get(side), current)) {
        this.activeBindings.delete(side);
      }
    }
    if (!this.isLoaded || generation !== this.loadGeneration)
      return;
    const slaveLeaves = this.findSlaveLeaves(desired.binding.slaveId, side);
    const slaveLeaf = slaveLeaves.shift() || null;
    slaveLeaves.forEach((duplicate) => {
      this.removeHiddenHeader(duplicate);
      duplicate.detach();
    });
    if (slaveLeaf) {
      const parentEl = (_a = slaveLeaf.parent) == null ? void 0 : _a.containerEl;
      const bindingWasInactive = !this.bindingsMatch(current, desired.binding);
      if (bindingWasInactive || !(parentEl == null ? void 0 : parentEl.hasClass("contextual-split-hidden-header"))) {
        this.applySplitPresentation(slaveLeaf, desired.binding, desired.masterLeaf);
      }
      this.activeBindings.set(side, desired.binding);
      return;
    }
    if (this.bindingsMatch(this.activeBindings.get(side), desired.binding)) {
      this.activeBindings.delete(side);
    }
    await this.activateSplitNow(desired.masterLeaf, desired.binding, side, generation);
  }
  findVisibleBinding(side) {
    const bindings = (this.plugin.settings.mySideBar.tabs.bindings || []).filter((b) => this.canDisplay(b));
    const preferred = this.preferredMasterLeaves.get(side);
    if (preferred) {
      const binding = bindings.find((candidate) => this.bindingsMatch(candidate, preferred.binding));
      const isVisible = binding && preferred.leaf.view.getViewType() === binding.masterId && this.getLeafSide(preferred.leaf) === side && preferred.leaf.view.containerEl.isShown();
      if (binding && isVisible)
        return { binding, masterLeaf: preferred.leaf };
      this.preferredMasterLeaves.delete(side);
    }
    const active = this.activeBindings.get(side);
    if (active) {
      const binding = bindings.find((candidate) => this.bindingsMatch(candidate, active));
      if (binding) {
        const masterLeaf = this.findVisibleMasterLeaf(binding.masterId, side);
        if (masterLeaf)
          return { binding, masterLeaf };
      }
    }
    for (const binding of bindings) {
      const masterLeaf = this.findVisibleMasterLeaf(binding.masterId, side);
      if (masterLeaf)
        return { binding, masterLeaf };
    }
    return null;
  }
  findVisibleMasterLeaf(masterId, side) {
    return this.findLeavesByType(masterId).find(
      (leaf) => this.getLeafSide(leaf) === side && leaf.view.containerEl.isShown()
    );
  }
  bindingsMatch(first, second) {
    return !!first && !!second && first.masterId === second.masterId && first.slaveId === second.slaveId;
  }
  isMasterVisible(masterId, side) {
    const leaves = this.findLeavesByType(masterId);
    return leaves.some((l) => {
      if (!l.view.containerEl.isShown())
        return false;
      if (side && this.getLeafSide(l) !== side)
        return false;
      return true;
    });
  }
  saveSplitState() {
    this.activeBindings.forEach((binding, side) => {
      const slaveLeaf = this.findUniqueSlaveLeaf(binding.slaveId, side);
      if (slaveLeaf) {
        const slaveSide = this.getLeafSide(slaveLeaf);
        if (slaveSide !== side)
          return;
        const parent = slaveLeaf.parent;
        if (parent && typeof parent.dimension === "number") {
          let dim = parent.dimension;
          dim = Math.round(dim);
          if (dim < 10)
            dim = 10;
          if (dim > 90)
            dim = 90;
          if (binding.splitRatio !== dim) {
            binding.splitRatio = dim;
            void this.plugin.saveSettings().catch(reportApplyError);
          }
        }
      }
    });
  }
  async activateSplit(masterLeaf, binding) {
    const side = this.getLeafSide(masterLeaf);
    if (side === "unknown")
      return;
    await this.enqueueSideOperation(side, async (generation) => {
      if (!this.isMasterVisible(binding.masterId, side))
        return;
      await this.activateSplitNow(masterLeaf, binding, side, generation);
    });
  }
  async activateSplitNow(masterLeaf, binding, side, generation) {
    var _a;
    if (!this.isLoaded || generation !== this.loadGeneration)
      return;
    if (!this.canDisplay(binding))
      return;
    let slaveLeaf = this.findUniqueSlaveLeaf(binding.slaveId, side);
    if (!slaveLeaf) {
      try {
        slaveLeaf = this.app.workspace.createLeafBySplit(masterLeaf, "horizontal");
      } catch (e) {
        console.error("Assistant: Failed to create contextual split leaf", e);
        return;
      }
      this.pendingSlaveLeaves.set(side, slaveLeaf);
      slaveLeaf.view.containerEl.dataset.assistantContextualSlave = "true";
      try {
        await slaveLeaf.setViewState({ type: binding.slaveId });
      } catch (e) {
        console.error("Assistant: Failed to create contextual split slave", e);
        const ownsPendingLeaf = this.pendingSlaveLeaves.get(side) === slaveLeaf;
        if (ownsPendingLeaf) {
          this.pendingSlaveLeaves.delete(side);
          this.removeHiddenHeader(slaveLeaf);
          slaveLeaf.detach();
          if (generation === this.loadGeneration && this.bindingsMatch(this.activeBindings.get(side), binding)) {
            this.activeBindings.delete(side);
          }
        }
        return;
      }
      if (this.pendingSlaveLeaves.get(side) !== slaveLeaf)
        return;
      this.pendingSlaveLeaves.delete(side);
      const desired = this.findVisibleBinding(side);
      const isCurrent = this.isLoaded && generation === this.loadGeneration && ((_a = this.plugin.settings.mySideBar.tabs) == null ? void 0 : _a.enabled) && this.bindingsMatch(desired == null ? void 0 : desired.binding, binding) && (desired == null ? void 0 : desired.masterLeaf) === masterLeaf && this.getLeafSide(slaveLeaf) === side && slaveLeaf.view.getViewType() === binding.slaveId;
      if (!isCurrent) {
        this.removeHiddenHeader(slaveLeaf);
        slaveLeaf.detach();
        if (this.bindingsMatch(this.activeBindings.get(side), binding)) {
          this.activeBindings.delete(side);
        }
        return;
      }
      slaveLeaf.view.containerEl.dataset.assistantContextualSlave = "true";
      if (!desired)
        return;
      binding = desired.binding;
      masterLeaf = desired.masterLeaf;
    }
    this.applySplitPresentation(slaveLeaf, binding, masterLeaf);
    this.activeBindings.set(side, binding);
  }
  applySplitPresentation(slaveLeaf, binding, masterLeaf) {
    var _a, _b;
    const parent = slaveLeaf.parent;
    if (parent && parent.containerEl) {
      parent.containerEl.addClass("contextual-split-hidden-header");
      if (typeof parent.setDimension === "function") {
        let dim = (_a = binding.splitRatio) != null ? _a : 50;
        dim = Math.round(dim);
        if (dim < 10)
          dim = 10;
        if (dim > 90)
          dim = 90;
        const split = parent.parent;
        if (split && split.children) {
          const others = split.children.filter((c) => c !== parent);
          const masterParent = masterLeaf && ((_b = masterLeaf.parent) == null ? void 0 : _b.parent) === split ? masterLeaf.parent : null;
          const sibling = masterParent || others[0];
          if (sibling) {
            try {
              if (typeof parent.setDimension === "function") {
                parent.setDimension(dim);
              }
              if (typeof sibling.setDimension === "function") {
                sibling.setDimension(100 - dim);
              }
            } catch (e) {
              console.error("Assistant: Failed to set split dimension", e);
            }
          } else {
            try {
              if (typeof parent.setDimension === "function") {
                parent.setDimension(dim);
              }
            } catch (e) {
              console.error("Assistant: Failed to set split dimension (fallback)", e);
            }
          }
        }
      }
    }
  }
  async cleanupSplit(binding, side) {
    this.findSlaveLeaves(binding.slaveId, side).forEach((slaveLeaf) => {
      if (slaveLeaf.view.containerEl.dataset.assistantContextualSlave === "true") {
        this.removeHiddenHeader(slaveLeaf);
        slaveLeaf.detach();
      }
    });
  }
  cleanupOrphanSlavesOnSide(side) {
    const split = side === "left" ? this.app.workspace.leftSplit : this.app.workspace.rightSplit;
    if (!split)
      return;
    const pending = this.pendingSlaveLeaves.get(side);
    const orphanLeaves = [];
    this.iterateLeavesInSplit(split, (leaf) => {
      if (leaf !== pending && leaf.view.containerEl.dataset.assistantContextualSlave === "true") {
        orphanLeaves.push(leaf);
      }
    });
    orphanLeaves.forEach((leaf) => {
      this.removeHiddenHeader(leaf);
      leaf.detach();
    });
  }
  removeHiddenHeader(leaf) {
    var _a;
    const parent = leaf.parent;
    (_a = parent == null ? void 0 : parent.containerEl) == null ? void 0 : _a.removeClass("contextual-split-hidden-header");
  }
  findLeavesByType(type) {
    const leaves = [];
    this.app.workspace.iterateAllLeaves((l) => {
      if (l.view.getViewType() === type)
        leaves.push(l);
    });
    return leaves;
  }
  findUniqueSlaveLeaf(type, side) {
    return this.findSlaveLeaves(type, side)[0] || null;
  }
  findSlaveLeaves(type, side) {
    const found = [];
    const checkSplit = (split) => {
      if (!split)
        return;
      this.iterateLeavesInSplit(split, (l) => {
        if (side && this.getLeafSide(l) !== side)
          return;
        if (l.view.getViewType() === type && l.view.containerEl.dataset.assistantContextualSlave === "true") {
          found.push(l);
        }
      });
    };
    checkSplit(this.app.workspace.leftSplit);
    checkSplit(this.app.workspace.rightSplit);
    return found;
  }
  iterateLeavesInSplit(split, callback) {
    const visit = (item) => {
      var _a;
      const maybeLeaf = item;
      if (maybeLeaf.view && typeof maybeLeaf.view.getViewType === "function") {
        callback(maybeLeaf);
        return;
      }
      const parent = item;
      (_a = parent.children) == null ? void 0 : _a.forEach((child) => visit(child));
    };
    visit(split);
  }
  applyVisualOverride(leaf, binding) {
    if (!binding.groupName && !binding.groupSvg)
      return;
    const viewType = leaf.view.getViewType();
    const stateKey = this.getStateKey(leaf);
    if (!this.originalStates.has(stateKey)) {
      const icon = leaf.view.icon;
      const title = leaf.view.getDisplayText();
      this.originalStates.set(stateKey, { icon, title });
    }
    const workspaceTabs = leaf.parent;
    if (workspaceTabs && workspaceTabs.tabHeaderContainerEl) {
      const header = workspaceTabs.tabHeaderContainerEl.querySelector(`.workspace-tab-header[data-type="${viewType}"]`);
      if (header) {
        if (binding.groupName) {
          const titleEl = header.querySelector(".workspace-tab-header-inner-title");
          if (titleEl) {
            titleEl.textContent = binding.groupName;
            header.setAttribute("aria-label", binding.groupName);
          }
        }
        if (binding.groupSvg && binding.groupSvg.trim().length > 0) {
          const iconEl = header.querySelector(".workspace-tab-header-inner-icon");
          if (iconEl) {
            renderIconLike(iconEl, binding.groupSvg, "box");
          }
        }
        header.addClass("assistant-contextual-group-tab");
      }
    }
  }
  restoreVisuals(leaf, viewType) {
    const stateKey = this.getStateKey(leaf);
    const original = this.originalStates.get(stateKey);
    if (!original)
      return;
    const workspaceTabs = leaf.parent;
    if (workspaceTabs && workspaceTabs.tabHeaderContainerEl) {
      const header = workspaceTabs.tabHeaderContainerEl.querySelector(`.workspace-tab-header[data-type="${viewType}"]`);
      if (header) {
        const titleEl = header.querySelector(".workspace-tab-header-inner-title");
        if (titleEl) {
          titleEl.textContent = original.title;
          header.setAttribute("aria-label", original.title);
        }
        const iconEl = header.querySelector(".workspace-tab-header-inner-icon");
        if (iconEl) {
          iconEl.empty();
          (0, import_obsidian20.setIcon)(iconEl, original.icon);
        }
        header.removeClass("assistant-contextual-group-tab");
      }
    }
    this.originalStates.delete(stateKey);
  }
};

// src/sidebar/manager.ts
var SidebarManager = class {
  constructor(app, plugin) {
    this.isLoaded = false;
    this.app = app;
    this.plugin = plugin;
    this.autoHideFeature = new AutoHideFeature(app, plugin);
    this.ribbonFeature = new RibbonFeature(app, plugin);
    const available = (id) => id !== RECENT_VIEW || plugin.filesManager.recentFiles.available;
    this.contextualFeature = new ContextualSplitFeature(app, plugin, available);
    this.tabsFeature = new SidebarTabsFeature(
      app,
      plugin,
      () => this.contextualFeature.checkActiveBindingValidity(),
      available
    );
  }
  getMasterFor(id) {
    const { tabs } = this.plugin.settings.mySideBar;
    if (!this.isLoaded || !tabs.enabled)
      return;
    const binding = tabs.bindings.find((item) => item.slaveId === id);
    if (binding)
      return this.app.workspace.getLeavesOfType(binding.masterId)[0];
  }
  async refreshView(id) {
    var _a;
    const { tabs } = this.plugin.settings.mySideBar;
    if (!this.isLoaded || !tabs.enabled)
      return;
    this.contextualFeature.applyAllMasquerades();
    if ((_a = tabs.elements[id]) == null ? void 0 : _a.visible)
      await this.tabsFeature.applyLayout();
    await this.contextualFeature.checkActiveBindingValidity();
  }
  async onload() {
    if (this.isLoaded || !this.plugin.settings.mySideBar.enabled)
      return;
    this.isLoaded = true;
    await this.syncFeatures();
  }
  async syncFeatures() {
    var _a, _b, _c;
    const active = () => this.isLoaded && this.plugin.settings.mySideBar.enabled;
    if (!active())
      return;
    const settings = this.plugin.settings.mySideBar;
    if ((_a = settings.autoHide) == null ? void 0 : _a.enabled)
      this.autoHideFeature.onload();
    else
      this.autoHideFeature.onunload();
    if ((_b = settings.ribbon) == null ? void 0 : _b.enabled)
      await this.ribbonFeature.onload();
    else
      this.ribbonFeature.onunload();
    if (!active())
      return;
    if ((_c = settings.tabs) == null ? void 0 : _c.enabled) {
      await this.tabsFeature.onload();
      if (active() && settings.tabs.enabled)
        this.contextualFeature.onload();
    } else {
      this.contextualFeature.onunload();
      this.tabsFeature.onunload();
    }
  }
  onunload() {
    if (!this.isLoaded)
      return;
    this.isLoaded = false;
    this.autoHideFeature.onunload();
    this.ribbonFeature.onunload();
    this.tabsFeature.onunload();
    this.contextualFeature.onunload();
  }
  refreshAfterSoftStartup() {
    var _a, _b;
    if (!this.isLoaded || !this.plugin.settings.mySideBar.enabled)
      return;
    if ((_a = this.plugin.settings.mySideBar.ribbon) == null ? void 0 : _a.enabled)
      this.ribbonFeature.refreshAfterSoftStartup();
    if ((_b = this.plugin.settings.mySideBar.tabs) == null ? void 0 : _b.enabled)
      this.tabsFeature.refreshAfterSoftStartup();
  }
};

// src/sidebar/settings-ui.ts
var import_obsidian22 = require("obsidian");

// src/sidebar/group-modal.ts
var import_obsidian21 = require("obsidian");

// src/settings-list.ts
var obsidian2 = __toESM(require("obsidian"));
function createSettingsList(container, heading) {
  const { SettingGroup } = obsidian2;
  if (typeof SettingGroup === "function") {
    const group2 = new SettingGroup(container);
    group2.addClass("assistant-settings-group");
    if (heading)
      group2.setHeading(heading);
    let list = group2.listEl;
    if (!list) {
      group2.addSetting((setting) => {
        list = setting.settingEl.parentElement;
        setting.settingEl.remove();
      });
    }
    if (list) {
      list.addClass("assistant-settings-list");
      return list;
    }
  }
  const group = container.createDiv("assistant-settings-group");
  if (heading)
    group.createEl("h3", { text: heading, cls: "assistant-settings-heading" });
  return group.createDiv("assistant-settings-list");
}

// src/sidebar/group-modal.ts
var GroupModal = class extends import_obsidian21.Modal {
  constructor(app, manager, onSubmit) {
    super(app);
    this.masterId = "";
    this.slaveId = "";
    this.groupName = "";
    this.groupSvg = "";
    this.manager = manager;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("workspace-assistant-settings-modal");
    contentEl.createEl("h2", { text: t("Add New Group") });
    const fields = createSettingsList(contentEl);
    new import_obsidian21.Setting(fields).setName(t("Master View ID")).setDesc(t("The view ID of the main tab (will be replaced by the group tab)")).addText((text) => text.onChange((value) => this.masterId = value));
    new import_obsidian21.Setting(fields).setName(t("Slave View ID")).setDesc(t("The view ID of the split tab (hidden until group is active)")).addText((text) => text.onChange((value) => this.slaveId = value));
    new import_obsidian21.Setting(fields).setName(t("Group Name")).setDesc(t("Name to display on the tab")).addText((text) => text.onChange((value) => this.groupName = value));
    new import_obsidian21.Setting(fields).setName(t("Group Icon")).setDesc(t("SVG Code or Lucide Icon Name")).addTextArea((text) => text.setPlaceholder('<svg...> or "star"').onChange((value) => this.groupSvg = value));
    new import_obsidian21.Setting(fields).addButton((btn) => btn.setButtonText(t("Add Group")).setCta().onClick(observe(async () => {
      if (await this.createGroup()) {
        this.close();
        this.onSubmit();
      }
    })));
  }
  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
  async createGroup() {
    const settings = this.manager.plugin.settings.mySideBar.tabs;
    if (!this.masterId || !this.slaveId) {
      new import_obsidian21.Notice(t("Error: Invalid ID"));
      return false;
    }
    const masterParams = settings.elements[this.masterId];
    const slaveParams = settings.elements[this.slaveId];
    if (!masterParams || !slaveParams) {
      new import_obsidian21.Notice(t("Error: Invalid ID"));
      return false;
    }
    if (masterParams.side !== slaveParams.side) {
      new import_obsidian21.Notice(t("Error: Same Side"));
      return false;
    }
    if (!settings.bindings)
      settings.bindings = [];
    if (settings.bindings.some((b) => b.masterId === this.masterId)) {
      new import_obsidian21.Notice(t("Error: Master ID already bound"));
      return false;
    }
    const newBinding = {
      masterId: this.masterId,
      slaveId: this.slaveId,
      groupName: this.groupName,
      groupSvg: this.groupSvg
    };
    settings.bindings.push(newBinding);
    settings.elements[this.slaveId].visible = false;
    settings.elements[this.masterId].visible = true;
    settings.elements[this.slaveId].order = settings.elements[this.masterId].order + 0.01;
    const all = Object.values(settings.elements).sort((a, b) => a.order - b.order);
    all.forEach((el, idx) => el.order = idx);
    await this.manager.plugin.saveSettings();
    const leaves = this.manager.contextualFeature.findLeavesByType(this.masterId);
    leaves.forEach((l) => this.manager.contextualFeature.applyVisualOverride(l, newBinding));
    await this.manager.tabsFeature.applyLayout();
    return true;
  }
};

// src/sidebar/settings-ui.ts
function renderSidebarSettings(containerEl, manager, refresh) {
  createToggledSubSection(
    refresh,
    containerEl,
    "Auto Hide",
    () => {
      var _a, _b, _c;
      return (_c = (_b = (_a = manager.plugin.settings.mySideBar) == null ? void 0 : _a.autoHide) == null ? void 0 : _b.enabled) != null ? _c : true;
    },
    moduleToggle(
      manager.plugin,
      () => manager.plugin.settings.mySideBar.autoHide,
      manager.autoHideFeature,
      () => manager.plugin.settings.mySideBar.enabled
    ),
    (contentEl) => {
      renderAutoHideSettings(contentEl, manager);
    }
  );
  createToggledSubSection(
    refresh,
    containerEl,
    "Ribbon Buttons",
    () => {
      var _a, _b, _c;
      return (_c = (_b = (_a = manager.plugin.settings.mySideBar) == null ? void 0 : _a.ribbon) == null ? void 0 : _b.enabled) != null ? _c : true;
    },
    moduleToggle(
      manager.plugin,
      () => manager.plugin.settings.mySideBar.ribbon,
      manager.ribbonFeature,
      () => manager.plugin.settings.mySideBar.enabled
    ),
    (contentEl) => {
      renderRibbonSettings(contentEl, manager);
    }
  );
  createToggledSubSection(
    refresh,
    containerEl,
    "Sidebar Tabs",
    () => {
      var _a, _b, _c;
      return (_c = (_b = (_a = manager.plugin.settings.mySideBar) == null ? void 0 : _a.tabs) == null ? void 0 : _b.enabled) != null ? _c : true;
    },
    moduleToggle(
      manager.plugin,
      () => manager.plugin.settings.mySideBar.tabs,
      {
        async onload() {
          await manager.tabsFeature.onload();
          if (!manager.plugin.settingsWriter.isClosed() && manager.plugin.settings.mySideBar.enabled && manager.plugin.settings.mySideBar.tabs.enabled)
            manager.contextualFeature.onload();
        },
        onunload() {
          manager.contextualFeature.onunload();
          manager.tabsFeature.onunload();
        }
      },
      () => manager.plugin.settings.mySideBar.enabled
    ),
    (contentEl) => {
      renderSidebarTabsSettings(contentEl, manager, refresh);
    }
  );
}
function renderAutoHideSettings(containerEl, manager) {
  const plugin = manager.plugin;
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Left sidebar hover",
    desc: "Enables the expansion and collapsing of the left sidebar on hover.",
    control: { type: "toggle" },
    path: "mySideBar.autoHide.leftSidebar"
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Right sidebar hover",
    desc: "Enables the expansion and collapsing of the right sidebar on hover. Only collapses the right panel unless you have a right ribbon.",
    control: { type: "toggle" },
    path: "mySideBar.autoHide.rightSidebar"
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Sync left and right",
    desc: "If enabled, hovering over the right sidebar will also expand the left sidebar at the same time, and vice versa. (Left and Right sidebar must both be enabled above)",
    control: { type: "toggle" },
    path: "mySideBar.autoHide.syncLeftRight"
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Overlay mode",
    desc: "When enabled, sidebars will slide over the main content without affecting the layout. When disabled, sidebars will expand by pushing content.",
    control: { type: "toggle" },
    path: "mySideBar.autoHide.overlayMode",
    onChanged: (value) => {
      document.body.toggleClass("sidebar-overlay-mode", value);
    }
  });
  if ("field" in containerEl)
    containerEl = containerEl.section("Behavior");
  else
    rows(containerEl).custom("Behavior", void 0, (row) => {
      row.setHeading();
    });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Left sidebar pixel trigger",
    desc: "Specify the number of pixels from the left edge of the editor that will trigger the left sidebar to open on hover (must be greater than 0)",
    control: { type: "text" },
    path: "mySideBar.autoHide.leftSideBarPixelTrigger",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) > 0
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Right sidebar pixel trigger",
    desc: "Specify the number of pixels from the right edge of the editor that will trigger the right sidebar to open on hover (must be greater than 0)",
    control: { type: "text" },
    path: "mySideBar.autoHide.rightSideBarPixelTrigger",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) > 0
  });
  if ("field" in containerEl)
    containerEl = containerEl.section("Timing");
  else
    rows(containerEl).custom("Timing", void 0, (row) => {
      row.setHeading();
    });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Sidebar collapse delay",
    desc: "The delay in milliseconds before the sidebar collapses after the mouse has left. Enter '0' to disable delay.",
    control: { type: "text" },
    path: "mySideBar.autoHide.sidebarDelay",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) >= 0
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Sidebar expand delay",
    desc: "The delay in milliseconds before the sidebar expands after hovering. Default is 200ms.",
    control: { type: "text" },
    path: "mySideBar.autoHide.sidebarExpandDelay",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) >= 0
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Expand/collapse animation speed",
    desc: "The speed of the sidebar expand/collapse animation in milliseconds.",
    control: { type: "text" },
    path: "mySideBar.autoHide.expandCollapseSpeed",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) > 0,
    onChanged: () => manager.autoHideFeature.updateCSSVariables()
  });
  if ("field" in containerEl)
    containerEl = containerEl.section("Appearance");
  else
    rows(containerEl).custom("Appearance", void 0, (row) => {
      row.setHeading();
    });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Left sidebar maximum width",
    desc: "Specify the maximum width in pixels for the left sidebar when expanded",
    control: { type: "text" },
    path: "mySideBar.autoHide.leftSidebarMaxWidth",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) > 0,
    onChanged: () => manager.autoHideFeature.updateCSSVariables()
  });
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Right sidebar maximum width",
    desc: "Specify the maximum width in pixels for the right sidebar when expanded",
    control: { type: "text" },
    path: "mySideBar.autoHide.rightSidebarMaxWidth",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) > 0,
    onChanged: () => manager.autoHideFeature.updateCSSVariables()
  });
}
function renderRibbonSettings(containerEl, manager) {
  if (!("field" in containerEl))
    containerEl.empty();
  const plugin = manager.plugin;
  const settings = plugin.settings.mySideBar.ribbon;
  fieldsFor(rows(containerEl), settingsOf(plugin)).field({
    name: "Startup Display Delay",
    desc: "Delay in milliseconds before showing ribbon icons on startup. If 'My Plugins' is enabled, this acts as a buffer time added to the max plugin load delay.",
    control: { type: "text", placeholder: "1000" },
    path: "mySideBar.ribbon.ribbonDisplayDelay",
    fromStorage: String,
    toStorage: (value) => parseInt(value),
    validate: (value) => parseInt(value) >= 0
  });
  if ("field" in containerEl)
    containerEl.custom(
      "Drag to reorder",
      "Drag to reorder ribbon icons. Click eye icon to toggle visibility.",
      (row) => renderIcons(row.settingEl.createDiv({ cls: "workspace-native-list" }))
    );
  else
    void manager.ribbonFeature.processRibbon().then(() => renderIcons(containerEl));
  function renderIcons(containerEl2) {
    const elements = Object.values(settings.elements).sort((a, b) => a.order - b.order);
    const info = containerEl2.createEl("div", { cls: "setting-item-description" });
    info.style.marginBottom = "10px";
    info.innerText = t("Drag to reorder ribbon icons. Click eye icon to toggle visibility.");
    const rowsContainer = containerEl2.createEl("div");
    rowsContainer.addClass("statusbar-organizer-rows-container");
    if (elements.length === 0) {
      rowsContainer.createEl("div", { text: t("No ribbon elements found yet.") });
      return;
    }
    elements.forEach((el) => {
      renderRibbonRow(rowsContainer, el, manager, elements);
    });
  }
}
function renderRibbonRow(container, el, manager, allElements) {
  const rowEntry = container.createEl("div");
  rowEntry.addClass("statusbar-organizer-row");
  rowEntry.style.gridTemplateColumns = "2em 1fr 2em";
  if (!el.visible)
    rowEntry.addClass("statusbar-organizer-row-hidden");
  rowEntry.setAttribute("data-ribbon-id", el.id);
  const handle = rowEntry.createEl("span");
  handle.addClass("statusbar-organizer-row-handle");
  handle.addEventListener(
    "mousedown",
    (e) => handleRibbonDrag(e, rowEntry, el, manager, container, allElements)
  );
  const nameContainer = rowEntry.createEl("span", { cls: "statusbar-organizer-row-title" });
  nameContainer.style.display = "flex";
  nameContainer.style.alignItems = "center";
  nameContainer.style.gap = "8px";
  if (el.icon) {
    const iconSpan = nameContainer.createEl("span");
    renderIconLike(iconSpan, el.icon);
    const svg = iconSpan.querySelector("svg");
    if (svg) {
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      svg.style.verticalAlign = "middle";
    }
  }
  nameContainer.createEl("span", { text: el.name || el.id });
  const visBtn = rowEntry.createEl("span", { cls: "statusbar-organizer-row-visibility" });
  visBtn.style.cursor = "pointer";
  (0, import_obsidian22.setIcon)(visBtn, el.visible ? "eye" : "eye-off");
  visBtn.addEventListener("click", observe(async () => {
    await manager.ribbonFeature.toggleVisibility(el.id);
    if (manager.plugin.settings.mySideBar.ribbon.elements[el.id].visible) {
      rowEntry.removeClass("statusbar-organizer-row-hidden");
      (0, import_obsidian22.setIcon)(visBtn, "eye");
    } else {
      rowEntry.addClass("statusbar-organizer-row-hidden");
      (0, import_obsidian22.setIcon)(visBtn, "eye-off");
    }
  }));
}
function handleRibbonDrag(e, row, el, manager, container, allElements) {
  e.preventDefault();
  const startY = e.clientY;
  const startIndex = Array.from(container.children).indexOf(row);
  let newIndex = startIndex;
  const onMouseMove = (moveEvent) => {
    const currentY = moveEvent.clientY;
    const siblings = Array.from(container.children);
    const rowHeight = row.offsetHeight;
    const delta = Math.round((currentY - startY) / rowHeight);
    newIndex = Math.max(0, Math.min(siblings.length - 1, startIndex + delta));
    siblings.forEach((sibling, index) => {
      if (sibling === row)
        return;
      if (index === newIndex) {
        if (startIndex < newIndex)
          sibling.after(row);
        else
          sibling.before(row);
      }
    });
  };
  const onMouseUp = observe(async () => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
    if (newIndex !== startIndex) {
      allElements.splice(startIndex, 1);
      allElements.splice(newIndex, 0, el);
      allElements.forEach((item, index) => {
        manager.plugin.settings.mySideBar.ribbon.elements[item.id].order = index;
      });
      await manager.plugin.saveSettings();
      await manager.ribbonFeature.processRibbon();
    }
  });
  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}
function renderSidebarTabsSettings(containerEl, manager, refresh) {
  if (!("field" in containerEl))
    containerEl.empty();
  const settings = manager.plugin.settings.mySideBar.tabs;
  rows(containerEl).custom("Scan Current Layout", "Scan and apply", (row) => {
    row.addButton(
      (btn) => btn.setButtonText(t("Scan")).onClick(observe(async () => {
        await manager.tabsFeature.scanAndApply();
        "field" in containerEl ? refresh == null ? void 0 : refresh() : renderSidebarTabsSettings(containerEl, manager);
      }))
    );
  });
  rows(containerEl).custom("Add New Group", "Create a new contextual group binding", (row) => {
    row.addButton(
      (btn) => btn.setButtonText(t("Add Group")).onClick(() => {
        new GroupModal(
          manager.app,
          manager,
          () => "field" in containerEl ? refresh == null ? void 0 : refresh() : renderSidebarTabsSettings(containerEl, manager)
        ).open();
      })
    );
  });
  if ("field" in containerEl) {
    containerEl.custom(
      "Manage placement of sidebar tabs (like File Explorer, Search).",
      void 0,
      (row) => renderTabLists(row.settingEl.createDiv({ cls: "workspace-native-list" }), manager),
      [t("Left Sidebar"), t("Right Sidebar"), t("Hidden")]
    );
  } else
    renderTabLists(containerEl, manager);
}
function renderTabLists(containerEl, manager) {
  const settings = manager.plugin.settings.mySideBar.tabs;
  const elements = Object.values(settings.elements).sort((a, b) => a.order - b.order);
  const bindings = settings.bindings || [];
  const slaveIds = bindings.map((b) => b.slaveId);
  const leftElements = elements.filter((e) => e.side === "left" && e.visible && !slaveIds.includes(e.id));
  const rightElements = elements.filter((e) => e.side === "right" && e.visible && !slaveIds.includes(e.id));
  const hiddenElements = elements.filter((e) => !e.visible && !slaveIds.includes(e.id));
  renderTabGroup(containerEl, t("Left Sidebar"), leftElements, manager);
  renderTabGroup(containerEl, t("Right Sidebar"), rightElements, manager);
  renderTabGroup(containerEl, t("Hidden"), hiddenElements, manager);
}
function redrawTabList(container, manager) {
  const list = container.closest(".workspace-native-list");
  if (list) {
    list.empty();
    renderTabLists(list, manager);
  } else if (container.parentElement) {
    renderSidebarTabsSettings(container.parentElement, manager);
  }
}
function renderTabGroup(container, title, groupElements, manager) {
  if (groupElements.length === 0 && title !== t("Hidden"))
    return;
  const heading = container.createEl("div", {
    cls: "setting-item setting-item-heading",
    text: title
  });
  heading.style.color = "var(--text-success)";
  if (groupElements.length === 0) {
    const emptyEl = container.createEl("div", { text: t("No elements"), cls: "setting-item-description" });
    emptyEl.style.marginBottom = "20px";
    emptyEl.style.fontStyle = "italic";
    return;
  }
  const listContainer = container.createDiv();
  groupElements.forEach((el) => {
    renderTabRow(listContainer, el, manager);
  });
}
function renderTabRow(container, el, manager) {
  const row = container.createEl("div", { cls: "setting-item" });
  row.style.borderTop = "none";
  row.style.borderBottom = "1px solid var(--background-modifier-border)";
  row.style.display = "flex";
  row.style.alignItems = "center";
  row.setAttribute("data-tab-id", el.id);
  const settings = manager.plugin.settings.mySideBar.tabs;
  const bindings = settings.bindings || [];
  const binding = bindings.find((b) => b.masterId === el.id);
  const handle = row.createEl("span");
  handle.addClass("statusbar-organizer-row-handle");
  handle.style.marginRight = "8px";
  handle.style.flexShrink = "0";
  handle.style.alignSelf = "center";
  handle.addEventListener("mousedown", (e) => handleTabDrag(e, row, el, manager, container));
  const iconToUse = binding && binding.groupSvg ? binding.groupSvg : el.icon;
  if (iconToUse) {
    const iconSpan = row.createEl("span");
    iconSpan.style.display = "flex";
    iconSpan.style.alignItems = "center";
    iconSpan.style.marginRight = "8px";
    iconSpan.style.color = "var(--text-muted)";
    iconSpan.style.flexShrink = "0";
    iconSpan.style.alignSelf = "center";
    renderIconLike(iconSpan, iconToUse);
    const svg = iconSpan.querySelector("svg");
    if (svg) {
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
    }
  }
  const info = row.createEl("div", { cls: "setting-item-info" });
  info.style.alignSelf = "center";
  let displayName = el.id;
  if (binding) {
    const namePart = binding.groupName ? binding.groupName : "Group";
    displayName = `${namePart} (${binding.masterId} + ${binding.slaveId})`;
  }
  info.createEl("div", { cls: "setting-item-name", text: displayName });
  const control = row.createEl("div", { cls: "setting-item-control" });
  if (binding) {
    new import_obsidian22.ButtonComponent(control).setButtonText(t("Unbind")).setWarning().onClick(observe(async () => {
      const index = bindings.indexOf(binding);
      if (index > -1) {
        const master = settings.elements[binding.masterId];
        const slave = settings.elements[binding.slaveId];
        if (slave && master) {
          slave.visible = true;
          slave.side = master.side;
          slave.order = master.order + 0.5;
          const all = Object.values(settings.elements).sort((a, b) => a.order - b.order);
          all.forEach((item, idx) => item.order = idx);
        }
        bindings.splice(index, 1);
        settings.bindings = bindings;
        await manager.plugin.saveSettings();
        const leaves = manager.contextualFeature.findLeavesByType(binding.masterId);
        leaves.forEach((l) => manager.contextualFeature.restoreVisuals(l, binding.masterId));
        await manager.tabsFeature.applyLayout();
        redrawTabList(container, manager);
      }
    }));
  } else {
    new import_obsidian22.DropdownComponent(control).addOption("left", t("Left Sidebar")).addOption("right", t("Right Sidebar")).addOption("hidden", t("Hidden")).setValue(el.visible ? el.side : "hidden").onChange(observe(async (value) => {
      if (value === "hidden") {
        await manager.tabsFeature.updateTab(el.id, { visible: false });
      } else {
        await manager.tabsFeature.updateTab(el.id, { side: value, visible: true });
      }
      redrawTabList(container, manager);
    }));
  }
}
function handleTabDrag(e, row, el, manager, container) {
  e.preventDefault();
  const startY = e.clientY;
  const startIndex = Array.from(container.children).indexOf(row);
  let newIndex = startIndex;
  const onMouseMove = (moveEvent) => {
    const currentY = moveEvent.clientY;
    const siblings = Array.from(container.children);
    const rowHeight = row.offsetHeight;
    const delta = Math.round((currentY - startY) / rowHeight);
    newIndex = Math.max(0, Math.min(siblings.length - 1, startIndex + delta));
    siblings.forEach((sibling, index) => {
      if (sibling === row)
        return;
      if (index === newIndex) {
        if (startIndex < newIndex)
          sibling.after(row);
        else
          sibling.before(row);
      }
    });
  };
  const onMouseUp = observe(async () => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
    if (newIndex !== startIndex) {
      const settings = manager.plugin.settings.mySideBar.tabs;
      const siblings = Array.from(container.children);
      const orderedIds = siblings.map((s) => s.getAttribute("data-tab-id")).filter((id) => id && settings.elements[id]);
      if (orderedIds.length > 0) {
        const subsetElements = orderedIds.map((id) => settings.elements[id]);
        const availableOrders = subsetElements.map((x) => x.order).sort((a, b) => a - b);
        orderedIds.forEach((id, idx) => {
          if (id) {
            settings.elements[id].order = availableOrders[idx];
          }
        });
      }
      const bindings = settings.bindings || [];
      bindings.forEach((b) => {
        const master = settings.elements[b.masterId];
        const slave = settings.elements[b.slaveId];
        if (master && slave) {
          slave.order = master.order + 0.01;
        }
      });
      const all = Object.values(settings.elements).sort((a, b) => a.order - b.order);
      all.forEach((item, index) => item.order = index);
      await manager.plugin.saveSettings();
      await manager.tabsFeature.applyLayout();
    }
  });
  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

// src/main.ts
var AssistantPlugin = class extends import_obsidian23.Plugin {
  constructor() {
    super(...arguments);
    this.settingsWriter = settingsWriter(this, () => this.settings, (data) => this.saveData(data));
  }
  async onload() {
    watchExit(this, this.settingsWriter);
    console.log(t("Loading Workspace Assistant..."));
    console.log(t("Loading Settings..."));
    await this.loadSettings();
    this.filesManager = new FilesManager(this.app, this);
    this.pluginsManager = new PluginsManager(this.app, this);
    this.statusBarManager = new StatusBarManager(this.app, this);
    this.snippetsManager = new SnippetsManager(this.app, this);
    this.sidebarManager = new SidebarManager(this.app, this);
    await this.filesManager.initialize();
    if (this.settings.myFiles.enabled)
      await this.filesManager.onload();
    if (this.settings.myPlugins.enabled)
      await this.pluginsManager.onload();
    if (this.settings.myStatusBar.enabled)
      await this.statusBarManager.onload();
    if (this.settings.mySnippets.enabled)
      await this.snippetsManager.onload();
    if (this.settings.mySideBar.enabled)
      await this.sidebarManager.onload();
    this.addCommand({
      id: "toggle-attachment-folders",
      name: t("Toggle visibility of hidden folders"),
      callback: () => {
        if (this.settings.myFiles.enabled && this.settings.myFiles.hideFolders.enabled) {
          handleChange(() => this.filesManager.hideFolders.toggleFunctionality());
        }
      }
    });
    this.addCommand({
      id: `open-snippets-menu`,
      name: t(`Open snippets in status bar`),
      icon: `pantone-line`,
      callback: async () => {
        if (this.settings.mySnippets.enabled)
          this.snippetsManager.openMenu();
      }
    });
    this.addCommand({
      id: `open-snippets-create`,
      name: t(`Create new CSS snippet`),
      icon: `ms-css-file`,
      callback: async () => {
        if (this.settings.mySnippets.enabled)
          this.snippetsManager.openCreateModal();
      }
    });
    this.addSettingTab(new AssistantSettingsTab(this.app, this));
  }
  onunload() {
    var _a, _b, _c, _d, _e;
    void this.settingsWriter.stop().catch(reportApplyError);
    console.log(t("Unloading Workspace Assistant..."));
    (_a = this.filesManager) == null ? void 0 : _a.dispose();
    (_b = this.pluginsManager) == null ? void 0 : _b.onunload();
    (_c = this.statusBarManager) == null ? void 0 : _c.onunload();
    (_d = this.snippetsManager) == null ? void 0 : _d.onunload();
    (_e = this.sidebarManager) == null ? void 0 : _e.onunload();
  }
  async loadSettings() {
    const loadedData = await this.loadData();
    this.settings = normalizeSettings(loadedData);
    await this.saveSettings();
  }
  saveSettings() {
    return this.settingsWriter.request();
  }
};
var AssistantSettingsTab = class extends SearchableTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  defineSettings() {
    const tree = new SettingsTree(t, (key) => {
      var _a;
      return (_a = en_default[key]) != null ? _a : key;
    });
    this.renderSections(tree);
    return tree;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("workspace-assistant-settings");
    this.renderSections(containerEl);
  }
  renderSections(containerEl) {
    this.addPluginSection(
      containerEl,
      "My Files",
      () => this.plugin.settings.myFiles.enabled,
      moduleToggle(this.plugin, () => this.plugin.settings.myFiles, this.plugin.filesManager),
      (el) => {
        renderFilesSettings(el, this.plugin.filesManager, () => this.refreshSettings());
      }
    );
    this.addPluginSection(
      containerEl,
      "My Plugins",
      () => this.plugin.settings.myPlugins.enabled,
      moduleToggle(this.plugin, () => this.plugin.settings.myPlugins, this.plugin.pluginsManager),
      (el) => {
        renderPluginsSettings(el, this.plugin.pluginsManager, () => this.refreshSettings());
      }
    );
    this.addPluginSection(
      containerEl,
      "My Status Bar",
      () => this.plugin.settings.myStatusBar.enabled,
      moduleToggle(this.plugin, () => this.plugin.settings.myStatusBar, this.plugin.statusBarManager),
      (el) => {
        if ("field" in el)
          el.custom(
            "Drag to reorder",
            void 0,
            (row) => renderStatusBarSettings(
              row.settingEl.createDiv({ cls: "workspace-native-list" }),
              this.plugin.statusBarManager
            ),
            ["status bar", t("My Status Bar")]
          );
        else
          renderStatusBarSettings(el, this.plugin.statusBarManager);
      }
    );
    this.addPluginSection(
      containerEl,
      "My Snippets",
      () => this.plugin.settings.mySnippets.enabled,
      moduleToggle(this.plugin, () => this.plugin.settings.mySnippets, this.plugin.snippetsManager),
      (el) => {
        renderSnippetsSettings(el, this.plugin.snippetsManager);
      }
    );
    this.addPluginSection(
      containerEl,
      "My SideBar",
      () => this.plugin.settings.mySideBar.enabled,
      moduleToggle(this.plugin, () => this.plugin.settings.mySideBar, this.plugin.sidebarManager),
      (el) => {
        renderSidebarSettings(el, this.plugin.sidebarManager, () => this.refreshSettings());
      }
    );
  }
  addPluginSection(containerEl, key, isEnabled, onToggle, renderBody) {
    const title = t(key);
    if ("page" in containerEl) {
      const section = containerEl.group(containerEl.page(key), key);
      const aliases = {
        "My Files": [t("Folders to hide"), t("Recent files"), "exclude", "recent"],
        "My Plugins": [t("Default startup type for new plugins"), "delay"],
        "My Snippets": ["CSS", t("CSS snippet template")],
        "My SideBar": [t("Auto Hide"), t("Sidebar Tabs"), t("Ribbon Buttons")]
      };
      section.field(
        key,
        void 0,
        { type: "toggle" },
        isEnabled,
        async (enabled) => {
          await onToggle(enabled);
          this.refreshSettings();
        },
        aliases[key]
      );
      if (isEnabled())
        renderBody(section);
      return;
    }
    const details = createSettingsList(containerEl).createEl("details", { cls: "assistant-module-frame" });
    details.open = false;
    const summary = details.createEl("summary", { cls: "assistant-settings-section-header" });
    const titleContainer = summary.createEl("div", { cls: "settings-section-title" });
    titleContainer.createEl("strong", { text: title });
    const toggleContainer = summary.createEl("div");
    toggleContainer.onclick = (e) => e.stopPropagation();
    const toggleSetting = new import_obsidian23.Setting(toggleContainer).addToggle(
      (toggle) => toggle.setValue(isEnabled()).onChange(observe(async (value) => {
        await onToggle(value);
        this.display();
      }))
    );
    toggleSetting.settingEl.style.border = "none";
    toggleSetting.settingEl.style.padding = "0";
    toggleSetting.infoEl.remove();
    const content = details.createEl("div");
    if (isEnabled()) {
      renderBody(content);
    } else {
      content.createEl("i", { text: t("Feature is disabled.") });
    }
  }
};
