import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as portal from "@/features/client-portal";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
import type { CompanyStore } from "@/features/company-setup";
const factory = portal.createPortalStore;
let store: ReturnType<typeof factory>; let runtime: Parameters<typeof factory>[0]; let company: CompanyStore;
// 기능 : StrictMode에서 실제 조회에 사용되는 포털·브랜드 저장소만 관찰한다.
beforeEach(() => { vi.spyOn(portal, "createPortalStore").mockImplementation((...args) => { const result = factory(...args); const read = result.read; vi.spyOn(result, "read").mockImplementation((...input) => { store = result; runtime = args[0]; company = args[1] as CompanyStore; return read(...input); }); return result; }); });
const app = setupPreviewApp("/app/clients?tab=portal&visit=73#kept", true);
// 기능 : 현재 메모리 소유자 범위로만 준비와 결과 조회를 수행한다.
function scope() { const value = runtime.getSnapshot(); return { actorId: value.session!.id, workspaceId: value.workspaceId!, revision: value.revision }; }
// 기능 : React 정리 전 보관된 이전 제어를 직접 실행해 실제 handler 경계를 검증한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event: unknown) => unknown>>)[key]![name]!; }
// 기능 : OS 선택창 없이 메모리 파일 하나의 change만 전달한다.
async function select(file: File) { await act(async () => { const input = app.element<HTMLInputElement>('dialog input[type=file]'); Object.defineProperty(input, "files", { configurable: true, value: [file] }); input.dispatchEvent(new Event("change", { bubbles: true })); }); }

// 기능 : 이전 방문의 저장·복사·내부 링크는 새 이력 직후 실행되지 않는다.
it("rejects prior portal handlers before history cleanup", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try { const button = app.element<HTMLButtonElement>(".portal-enable"), save = handler(button), copy = handler(app.element(".client-portal-url")); const writes = vi.spyOn(store, "save");
    await act(async () => { const navigation = router.navigate("/app/clients?tab=portal&visit=new#kept"); save({ currentTarget: button }); copy({}); await navigation; });
    expect(writes).not.toHaveBeenCalled(); expect(writeText).not.toHaveBeenCalled();
  } finally { Reflect.deleteProperty(navigator, "clipboard"); }
});
// 기능 : 회사 브랜드 정상 갱신은 열려 있는 독립 헤더 초안을 폐기하지 않는다.
it("preserves the open header draft during company publication", async () => {
  vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ close: vi.fn() })); await app.click(".client-portal-upload"); const file = new File(["image"], "draft.png", { type: "image/png" }); await select(file);
  const row = company.company(scope().workspaceId)!;
  await act(async () => { await company.saveBranding(scope(), { defaults: { ...row.branding, header: "plant" }, logo: null, logoChanged: false, brandRevision: row.brandingRevision, companyRevision: row.settingsRevision }, new AbortController().signal); }); await app.settle();
  expect(document.querySelector(".portal-header-dialog")).not.toBeNull(); expect(app.element(".portal-header-dialog").textContent).toContain("draft.png");
});
// 기능 : 저장 확정 뒤 조회 실패는 쓰기를 반복하지 않고 같은 ID 조회로 복구한다.
it("recovers a committed result without repeating its write", async () => {
  const writes = vi.spyOn(store, "save"), read = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const result = await read(...args); if (fail && result.settings.revision > 0) throw new Error("readback failed"); return result; });
  await app.click(".portal-enable"); await app.waitFor(() => expect(app.element(".client-portal [role=alert]").textContent).toContain("readback failed")); expect(app.element("[data-settings-id]").textContent).toContain("revision 1");
  fail = false; await app.click(".client-portal [role=alert] button"); await app.settle(); expect(writes).toHaveBeenCalledTimes(1); expect(app.element(".client-notice").textContent).toContain("settings updated");
});
// 기능 : 저장 안내의 이전 닫기는 새 안내나 외부 초점을 변경하지 않는다.
it("does not steal external focus when dismissing a saved notice", async () => {
  await app.click(".portal-enable"); await app.settle(); const external = app.element(".portal-tools summary"); await act(async () => external.focus()); await app.click('[aria-label="Dismiss portal saved message"]'); expect(document.activeElement).toBe(external);
});

// 기능 : 디코딩 중 동기 제출과 닫힌 파일의 늦은 완료·제거가 새 헤더에 적용되지 않는다.
it("isolates decoding, stale file controls and modal focus", async () => {
  let resolve!: (value: ImageBitmap) => void; const bitmap = { close: vi.fn() } as unknown as ImageBitmap;
  vi.stubGlobal("createImageBitmap", vi.fn().mockImplementationOnce(() => new Promise<ImageBitmap>(done => { resolve = done; })).mockResolvedValue(bitmap));
  const writes = vi.spyOn(store, "save"); await app.click(".client-portal-upload");
  const input = app.element<HTMLInputElement>('dialog input[type=file]'), change = handler(input, "onChange"), form = app.element("dialog form"), submit = handler(form, "onSubmit");
  await act(async () => { Object.defineProperty(input, "files", { configurable: true, value: [new File(["old"], "old.png", { type: "image/png" })] }); change({ currentTarget: input }); await submit({ preventDefault() {}, stopPropagation() {} }); });
  expect(writes).not.toHaveBeenCalled(); const oldRemove = handler(app.element("dialog form>button"));
  await app.click("dialog .dialog__close"); expect(document.activeElement === app.element(".client-portal-upload")).toBe(true); await app.click(".client-portal-upload");
  await select(new File(["new"], "new.png", { type: "image/png" })); const outside = app.element(".portal-tools summary");
  await act(async () => { outside.focus(); oldRemove({}); resolve(bitmap); });
  expect(app.element("dialog").textContent).toContain("new.png"); expect(app.element("dialog").textContent).not.toContain("old.png"); expect(bitmap.close).toHaveBeenCalledTimes(2);
  await app.click("dialog .dialog__close"); expect(document.activeElement).toBe(outside);
});
// 기능 : 헤더의 확정 저장·조회 실패를 구분하고 재시도 성공은 쓰기 없이 진입점으로 복귀한다.
it("keeps the committed header ID through readback retry and IME", async () => {
  vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ close: vi.fn() })); const writes = vi.spyOn(store, "save"), read = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value = await read(...args); if (fail && value.settings.header) throw new Error("header lookup failed"); return value; });
  await app.click(".client-portal-upload"); await select(new File(["header"], "header.png", { type: "image/png" }));
  const form = app.element("dialog form");
  await act(async () => { form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); form.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  expect(writes).not.toHaveBeenCalled(); await app.click('dialog [type="submit"]'); await app.settle();
  expect(app.element('dialog [type="submit"]').textContent).toBe("Retry saved header lookup"); const headerId = app.element("[data-header-id]").getAttribute("data-header-id"); expect(headerId).toBeTruthy();
  fail = false; await act(async () => { const retry = app.element<HTMLButtonElement>('dialog [type="submit"]'); retry.focus(); retry.click(); }); await app.settle();
  expect(writes).toHaveBeenCalledTimes(1); expect(app.element("[data-header-id]").getAttribute("data-header-id")).toBe(headerId); expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement === app.element(".client-portal-upload")).toBe(true);
});
// 기능 : 관리자 미리보기의 현재 조회 실패를 표시하고 실패한 조회만 재시도하며 외부 초점을 유지한다.
it("separates preview read failure from stale data and consumes retry once", async () => {
  await app.click('[data-portal-focus="view"]'); await app.settle(); const read = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value = await read(...args); if (fail) throw new Error("preview lookup failed"); return value; });
  const row = company.company(scope().workspaceId)!;
  await act(async () => { await company.saveBranding(scope(), { defaults: { ...row.branding, header: "plant" }, logo: null, logoChanged: false, brandRevision: row.brandingRevision, companyRevision: row.settingsRevision }, new AbortController().signal); }); await app.settle();
  expect(app.element(".portal-admin-view [role=alert]").textContent).toContain("preview lookup failed");
  const retry = app.element<HTMLButtonElement>(".portal-admin-view [role=alert] button"), oldRetry = handler(retry); fail = false;
  const outside = app.element(".portal-tools summary"); await act(async () => { retry.focus(); retry.click(); outside.focus(); }); await app.settle(); const calls = vi.mocked(store.read).mock.calls.length;
  await act(async () => { oldRetry({ currentTarget: retry }); }); expect(vi.mocked(store.read).mock.calls.length).toBe(calls); expect(document.activeElement).toBe(outside); expect(document.querySelector(".portal-admin-view [role=alert]")).toBeNull();
});

// 기능 : 확정 헤더 조회 실패 뒤 취소도 저장을 보존하며 잠긴 화면 대신 현재 조회로 복구한다.
it("recovers current controls after cancelling a failed committed header lookup", async () => {
  vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ close: vi.fn() })); const writes = vi.spyOn(store, "save"), read = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value = await read(...args); if (fail && value.settings.header) throw new Error("header lookup failed"); return value; });
  await app.click(".client-portal-upload"); await select(new File(["header"], "kept.png", { type: "image/png" })); await app.click('dialog [type="submit"]'); await app.settle();
  const headerId = app.element("[data-header-id]").getAttribute("data-header-id"); fail = false; await app.click("dialog .dialog__close"); await app.settle();
  expect(writes).toHaveBeenCalledTimes(1); expect(app.element("[data-header-id]").getAttribute("data-header-id")).toBe(headerId); expect(app.element<HTMLButtonElement>(".portal-enable").disabled).toBe(false); expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement === app.element(".client-portal-upload")).toBe(true);
});

// 기능 : 첫 복사 문자열을 고정하고 같은 구간 중복과 다른 방문에 도착한 완료 안내를 차단한다.
it("drops a late copy result and allows a new visit to retry without clipboard access", async () => {
  let resolve!: () => void; const writeText = vi.fn().mockImplementationOnce(() => new Promise<void>(done => { resolve = done; })).mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try {
    const node = app.element(".client-portal-url"), copy = handler(node);
    await act(async () => { copy({}); copy({}); }); expect(writeText).toHaveBeenCalledTimes(1); expect(writeText.mock.calls[0]![0]).toContain("portalPreview=studio-a%3Aportal-settings#kept");
    await app.navigate("/app/clients?tab=portal&visit=next#new"); await app.settle(); await act(async () => resolve()); expect(document.querySelector(".portal-copy-message")).toBeNull();
    Reflect.deleteProperty(navigator, "clipboard"); await app.click(".client-portal-url"); expect(app.element(".portal-copy-message").textContent).toContain("could not");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } }); await app.click(".client-portal-url"); expect(app.element(".portal-copy-message").textContent).toContain("copied"); expect(writeText.mock.calls[1]![0]).toContain("visit=next&portalPreview=studio-a%3Aportal-settings#new");
  } finally { Reflect.deleteProperty(navigator, "clipboard"); }
});
