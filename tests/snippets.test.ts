import { expect, it, vi } from "vitest";
import CreateSnippetModal from "../src/snippets/modal/createSnippetModal";

function form(name: string) {
    const customCss = {
        snippets: [], getSnippetsFolder: () => ".custom/snippets",
        getSnippetPath: (n: string) => ".custom/snippets/" + n + ".css",
        setCssEnabledStatus: vi.fn(), requestLoadSnippets: vi.fn()
    };
    const vault = { adapter: {exists: vi.fn().mockResolvedValue(false), mkdir: vi.fn().mockResolvedValue(undefined)}, create: vi.fn().mockResolvedValue({}) };
    const app = {customCss, vault, openWithDefaultApp: vi.fn()};
    const modal = new CreateSnippetModal(app as any, {settings: {
        stylingTemplate: "body {}", snippetEnabledStatus: true, openSnippetFile: true
    }} as any);
    const close = vi.spyOn(modal, "close");
    modal.onOpen();
    modal.contentEl.querySelector("input")!.value = name;
    const button = modal.contentEl.querySelector("button")!;
    const submit = () => button.onclick!.call(button, new MouseEvent("click"));
    return {app, vault, close, modal, button, submit};
}

it.each(["图表", " 图表.CSS "])("creates %s once with a single extension", async name => {
    const {app, vault, close, submit} = form(name);
    await Promise.all([submit(), submit()]);
    expect(vault.create.mock.calls).toEqual([[".custom/snippets/图表.css", "body {}"]]);
    expect(app.customCss.requestLoadSnippets).toHaveBeenCalledTimes(1);
    expect(app.customCss.setCssEnabledStatus).toHaveBeenCalledWith("图表", true);
    expect(app.openWithDefaultApp).toHaveBeenCalledWith(".custom/snippets/图表.css");
    expect(close).toHaveBeenCalledTimes(1);
});

it.each([" ", "../test", "sub\\test", ".css", "CON", "a:b", "a."])("rejects %s", async name => {
    const {vault, submit, close} = form(name);
    await submit();
    expect(vault.create).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
});

it("retains the draft if a snippet already exists on disk or cannot be written", async () => {
    const {app, vault, close, modal, button, submit} = form("test");
    vault.adapter.exists.mockResolvedValueOnce(true);
    await submit();
    expect(vault.create).not.toHaveBeenCalled();
    vault.create.mockRejectedValueOnce(new Error("read-only"));
    await submit();
    expect(close).not.toHaveBeenCalled();
    expect(app.customCss.requestLoadSnippets).not.toHaveBeenCalled();
    expect(modal.contentEl.querySelector("textarea")!.value).toBe("body {}");
    expect(button.disabled).toBe(false);
    await submit();
    expect(close).toHaveBeenCalledOnce();
});

it("creates the configured snippets directory on first use only", async () => {
    const {vault, submit} = form("first");
    await submit();
    expect(vault.adapter.mkdir).toHaveBeenCalledExactlyOnceWith(".custom/snippets");
    expect(vault.adapter.mkdir.mock.invocationCallOrder[0]).toBeLessThan(vault.create.mock.invocationCallOrder[0]);

    const existing = form("second");
    existing.vault.adapter.exists.mockImplementation(async path => path === ".custom/snippets");
    await existing.submit();
    expect(existing.vault.adapter.mkdir).not.toHaveBeenCalled();
    expect(existing.vault.create).toHaveBeenCalledOnce();
});

it("keeps a failed folder creation editable and accepts a corrected retry", async () => {
    const {vault, button, modal, close, submit} = form("草稿.css");
    vault.adapter.mkdir.mockRejectedValueOnce(new Error("read-only config"));
    await submit();
    expect(vault.create).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(button.disabled).toBe(false);
    expect(modal.contentEl.querySelector("textarea")?.value).toBe("body {}");
    await submit();
    expect(vault.create).toHaveBeenCalledExactlyOnceWith(".custom/snippets/草稿.css", "body {}");
});

it("does not create twice if the host fails to reload a newly saved snippet", async () => {
    const {app, vault, close, submit} = form("retry.CSS.css");
    app.customCss.requestLoadSnippets.mockRejectedValueOnce(new Error("host reload failed"));
    await submit();
    await submit();
    expect(vault.create).toHaveBeenCalledExactlyOnceWith(".custom/snippets/retry.css", "body {}");
    expect(close).toHaveBeenCalledOnce();
    expect(app.openWithDefaultApp).not.toHaveBeenCalled();
    expect(app.customCss.setCssEnabledStatus).not.toHaveBeenCalled();
});
