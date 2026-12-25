import { normalizePath, Notice, type Plugin } from "obsidian";
import { t } from "../../../i18n/helpers";
import { SaveQueue } from "../../../utils/settings/save-queue";
import { watchExit } from "../../../utils/settings/lifecycle";
import { emptyHistory, parseHistory, type RecentHistory } from "./history";

export class RecentStore {
    data = emptyHistory();
    private readonly queue: SaveQueue<RecentHistory>;
    private writable = false;

    constructor(private readonly owner: Plugin) {
        this.queue = new SaveQueue(
            () => this.data,
            data => this.persist(data),
            () => { new Notice(t("Could not save recent files. Check the history file.")); }
        );
        watchExit(owner, this.queue);
    }

    private get path() {
        const { app, manifest } = this.owner;
        const dir = manifest.dir || `${app.vault.configDir}/plugins/${manifest.id}`;
        return normalizePath(`${dir}/recent-files.json`);
    }

    async load() {
        const { adapter } = this.owner.app.vault;
        try {
            if (await adapter.exists(this.path)) this.data = parseHistory(await adapter.read(this.path));
            this.writable = true;
        } catch {
            new Notice(t("Cannot read recent-files.json. History will only be kept in memory."));
        }
    }

    private async persist(data: RecentHistory) {
        const { adapter } = this.owner.app.vault;
        const text = JSON.stringify(data, null, 2) + "\n";
        if (await adapter.exists(this.path)) {
            // Guard against an unreadable replacement arriving from another device.
            await adapter.process(this.path, current => {
                parseHistory(current);
                return text;
            });
        } else {
            await adapter.write(this.path, text);
        }
    }

    save() {
        // The queue reports failed writes once per batch and retries on the next edit or quit.
        if (this.writable && !this.queue.isClosed()) void this.queue.request(180).catch(() => {});
    }

    stop() {
        return this.queue.stop();
    }
}
