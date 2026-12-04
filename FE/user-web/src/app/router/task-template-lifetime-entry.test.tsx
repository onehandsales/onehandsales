import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
import { QueryObserver } from "@tanstack/react-query";

let refetch: ReturnType<typeof vi.spyOn>;
// 기능 : 조회 observer 생성 전에 실제 재시도 호출을 기록한다.
beforeEach(() => { refetch = vi.spyOn(QueryObserver.prototype, "refetch"); });
const { element, click, choose, input, settle, waitFor } = setupPreviewApp("/app/tasks?tab=Templates", true);
// 기능 : 정리 전의 React 이벤트를 보관해 이전 방문에서 실행되는 경합을 재현한다.
function props(node: HTMLElement): Record<string, (...args: unknown[]) => unknown> {
  const key = Object.keys(node).find(value => value.startsWith("__reactProps$"))!;
  return (node as unknown as Record<string, Record<string, (...args: unknown[]) => unknown>>)[key]!;
}
// 기능 : 이름 작성 모달을 실제 목록 진입으로 연다.
async function openName() { await click(".task-templates-intro .task-primary"); await input(".template-name-dialog input", "Guarded"); }
// 기능 : 실제 생성한 빈 템플릿에서 구성 작업을 편집한다.
async function openEditor() { await openName(); await click(".template-name-dialog [type=submit]"); await waitFor(() => expect(document.querySelector(".template-heading")).not.toBeNull()); await click(".template-heading > .task-primary"); }
// 기능 : 템플릿 작성의 조합·닫기·실제 이동 직후 경합을 확인한다.
describe("G30 writing lifetime", () => {
  it("retries only the live failed read once and rejects the recovered handler", async () => {
    await choose('[aria-label="Template scenario"]', "read-error"); await settle();
    const retry = props(element('.template-read-state button')).onClick!; refetch.mockClear();
    await act(async () => { retry(); retry(); }); expect(refetch).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(document.querySelector('.task-templates-intro')).not.toBeNull());
    refetch.mockClear(); await act(async () => { retry(); }); expect(refetch).not.toHaveBeenCalled();
  });
  it("blocks retry and submit immediately after a scenario change", async () => {
    await choose('[aria-label="Template scenario"]', "read-error"); await settle();
    const retry = props(element('.template-read-state button')).onClick!; refetch.mockClear();
    await act(async () => { const field = element<HTMLSelectElement>('[aria-label="Template scenario"]'); field.value = 'normal'; field.dispatchEvent(new Event('change', { bubbles: true })); retry(); expect(refetch).not.toHaveBeenCalled(); });
    await settle(); await openName(); const submit = props(element('.template-name-dialog form')).onSubmit!;
    await act(async () => { const field = element<HTMLSelectElement>('[aria-label="Template scenario"]'); field.value = 'slow'; field.dispatchEvent(new Event('change', { bubbles: true })); void submit({ preventDefault() {} }); });
    await settle(1600); expect(document.querySelector('.template-heading')).toBeNull();
    expect(element<HTMLInputElement>('.template-name-dialog input').value).toBe('Guarded');
    await click('.template-name-dialog [type=submit]'); await waitFor(() => expect(element('.template-heading h2').textContent).toBe('Guarded'), 4000);
  });
  it("rejects the composition-ending submit and allows the next intent", async () => {
    await openName();
    await act(async () => {
      const field = element(".template-name-dialog input");
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      element(".template-name-dialog form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    await settle();
    expect(document.querySelector(".template-heading")).toBeNull();
    await click(".template-name-dialog [type=submit]");
    await waitFor(() => expect(element(".template-heading h2").textContent).toBe("Guarded"));
  });
  it("rejects a saved submit after closing and reopening the same form", async () => {
    await openName();
    const submit = props(element(".template-name-dialog form")).onSubmit!;
    await click(".template-name-dialog .dialog__close"); await settle();
    await openName();
    await act(async () => { void submit({ preventDefault() {} }); });
    await settle();
    expect(document.querySelector(".template-heading")).toBeNull();
    expect(element<HTMLInputElement>(".template-name-dialog input").value).toBe("Guarded");
  });
  it("rejects an old submit immediately after actual navigation before React cleanup", async () => {
    await openName();
    const submit = props(element(".template-name-dialog form")).onSubmit!;
    await act(async () => { const moved = router.navigate("/app/tasks?tab=Templates&visit=next"); void submit({ preventDefault() {} }); await moved; });
    await settle();
    expect(document.querySelector(".template-heading")).toBeNull();
  });
  it("rejects old option actions after cancel and reopening", async () => {
    await openEditor(); await click(".template-editor-dialog .dialog__close"); await settle();
    await click('[aria-label="Template options"]');
    const oldCreate = props(element('dialog nav[aria-label="Choose task template"] + button')).onClick!;
    await click('dialog .dialog__close'); await click('[aria-label="Template options"]');
    await act(async () => { oldCreate(); });
    expect(document.querySelector('.template-name-dialog')).toBeNull();
    expect(document.querySelector('nav[aria-label="Choose task template"]')).not.toBeNull();
  });
  it("locks draft changes before the pending render and saves the submitted snapshot", async () => {
    await openEditor(); await input('input[name="title"]', "Snapshot");
    const submit = props(element('.template-editor-dialog form')).onSubmit!;
    const change = props(element('input[name="title"]')).onChange!;
    await act(async () => { void submit({ preventDefault() {} }); change({ currentTarget: { value: "Too late" } }); void submit({ preventDefault() {} }); });
    await waitFor(() => expect(document.querySelectorAll('[data-template-task-id]')).toHaveLength(1));
    expect(element('.template-task-list summary').textContent).toBe("Snapshot");
  });
  it("discards cancelled decoding and old image retry without closing a reopened preview", async () => {
    let finish: ((bitmap: { close: () => void }) => void) | undefined;
    const decode = vi.fn().mockRejectedValueOnce(new Error("decode")).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })).mockResolvedValue({ close() {} });
    vi.stubGlobal("createImageBitmap", decode); vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:memory"); const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    await openEditor();
    // 기능 : 디스크 파일 없이 메모리 파일 선택 이벤트를 전달한다.
    async function selectFile() { await act(async () => { const field = element<HTMLInputElement>('[aria-label="Template task file"]'); Object.defineProperty(field, "files", { configurable: true, value: [new File(["test"], "memory.png", { type: "image/png" })] }); field.dispatchEvent(new Event("change", { bubbles: true })); }); }
    await selectFile(); const oldRetry = props(element('.template-files [role="alert"] button')).onClick!;
    await click('.template-files [role="alert"] button'); await click('.template-files [role="status"] button');
    await act(async () => { oldRetry(); finish?.({ close() {} }); });
    expect(decode).toHaveBeenCalledTimes(2); expect(document.querySelector('.template-file-card')).toBeNull();
    await selectFile(); await click('.template-file-preview');
    const oldClose = props(element('.template-image-dialog .dialog__close')).onClick!;
    await click('.template-image-dialog .dialog__close'); await click('.template-file-preview');
    await act(async () => { oldClose(); }); expect(document.querySelector('.template-image-dialog')).not.toBeNull();
    await click('.template-image-dialog .dialog__close'); await click('.template-file-remove'); expect(revoke).toHaveBeenCalled();
  });
});
