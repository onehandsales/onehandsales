import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as account from "@/features/account-settings";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";
const factory = account.createProfileStore;
let store: ReturnType<typeof factory>;
// 기능 : StrictMode가 실제로 사용하는 본인 프로필 저장소를 관찰한다.
beforeEach(() => { vi.spyOn(account, "createProfileStore").mockImplementation((...args) => { const value = factory(...args); const read = value.read; vi.spyOn(value, "read").mockImplementation((...input) => { store = value; return read(...input); }); return value; }); });
const app = setupPreviewApp("/app/settings/profile?keep=74#profile", true);
// 기능 : 렌더 전 연속 입력과 보관한 이전 제어를 실제 React handler에서 검증한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event: unknown) => unknown>>)[key]![name]!; }
// 기능 : 최신 전체 입력과 저장 잠금이 렌더보다 먼저 확정된다.
it("snapshots consecutive fields and rejects duplicate submit before rendering", async () => {
  const writes = vi.spyOn(store, "save"), submit = handler(app.element("form#personal-profile"), "onSubmit");
  await act(async () => { handler(app.element('[name=firstName]'), "onChange")({ target: { value: "새이름" } }); handler(app.element('[name=title]'), "onChange")({ target: { value: "Latest" } }); submit({ preventDefault() {} }); submit({ preventDefault() {} }); });
  await app.settle(); expect(writes).toHaveBeenCalledTimes(1); expect(writes.mock.calls[0]![1].draft).toMatchObject({ firstName: "새이름", title: "Latest" }); expect(app.element("[data-profile-revision]").dataset.profileRevision).toBe("1");
});
// 기능 : 확정 후 재조회 실패는 동일 ID를 읽기만 하며 revision을 늘리지 않는다.
it("retries only lookup after a committed profile write", async () => {
  const writes = vi.spyOn(store, "save"), original = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value = await original(...args); if (fail && value.revision) throw new Error("profile readback failed"); return value; });
  await app.input('[name=title]', "Committed"); await app.click(".company-save"); await app.settle(); expect(app.element(".company-save").textContent).toBe("Retry profile lookup");
  fail = false; await app.click(".company-save"); await app.settle(); expect(writes).toHaveBeenCalledTimes(1); expect(app.element("[data-profile-revision]").dataset.profileRevision).toBe("1");
});
// 기능 : 새 이력 직후 이전 제출·입력·내부 링크는 React 정리 전에도 실행되지 않는다.
it("rejects old handlers immediately after actual navigation", async () => {
  const writes = vi.spyOn(store, "save"), submit = handler(app.element("form#personal-profile"), "onSubmit"), edit = handler(app.element('[name=title]'), "onChange"), link = handler(app.element('.company-account-nav a[href*="company"]')); const preventDefault = vi.fn();
  await act(async () => { const move = router.navigate("/app/settings/profile?keep=new#new"); edit({ target: { value: "stale" } }); submit({ preventDefault() {} }); link({ preventDefault }); await move; });
  await app.settle(); expect(writes).not.toHaveBeenCalled(); expect(preventDefault).toHaveBeenCalled(); expect(app.element<HTMLInputElement>('[name=title]').value).toBe("");
});
// 기능 : 사진 읽기 잠금과 늦은 디코딩을 실제 파일 전송 없이 재현한다.
it("locks Save synchronously while decoding and preserves newer text", async () => {
  let resolve!: (bitmap: { close(): void }) => void; vi.stubGlobal("createImageBitmap", vi.fn(() => new Promise(done => { resolve = done; })));
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:local"); vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const writes = vi.spyOn(store, "save"), file = app.element<HTMLInputElement>('input[type=file]'), change = handler(file, "onChange"), submit = handler(app.element("form#personal-profile"), "onSubmit");
  await act(async () => { Object.defineProperty(file, "files", { configurable: true, value: [new File(["memory"], "local.png", { type: "image/png" })] }); change({ currentTarget: file }); submit({ preventDefault() {} }); });
  expect(writes).not.toHaveBeenCalled(); await app.input('[name=title]', "During decode"); await act(async () => resolve({ close() {} })); await app.click(".company-save"); await app.settle(); expect(writes.mock.calls[0]![1].draft.title).toBe("During decode");
});
// 기능 : 첫 오류와 조합 종료 확정 키를 검증하되 실제 OS IME를 대체 인증하지 않는다.
it("focuses the first error and blocks composition end Enter", async () => {
  await app.input('[name=firstName]', "  "); await app.click(".company-save"); expect(document.activeElement).toBe(app.element('[name=firstName]'));
  await app.input('[name=firstName]', "정상"); const writes = vi.spyOn(store, "save"), form = app.element("form#personal-profile");
  await act(async () => { form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); form.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  expect(writes).not.toHaveBeenCalled(); await app.click(".company-save"); await app.settle(); expect(writes).toHaveBeenCalledTimes(1);
});
// 기능 : 새 실패에는 새 Retry만 적용하고 이전 파일 입력은 취소 후 되살아나지 않는다.
it("rejects recovered retry and cancelled photo controls", async () => {
  await app.choose(".company-tools select", "read-error"); await app.settle(); const oldRetry = handler(app.element(".company-read-state button")); await app.click(".company-read-state button"); await app.settle(); const count = vi.mocked(store.read).mock.calls.length;
  await act(async () => oldRetry({})); expect(vi.mocked(store.read).mock.calls.length).toBe(count);
  const decode = vi.fn().mockResolvedValue({ close() {} }); vi.stubGlobal("createImageBitmap", decode); const file = app.element<HTMLInputElement>('input[type=file]'), oldChange = handler(file, "onChange");
  await app.click(".company-edit-actions button"); await act(async () => { Object.defineProperty(file, "files", { configurable: true, value: [new File(["old"], "old.png", { type: "image/png" })] }); oldChange({ currentTarget: file }); }); expect(decode).not.toHaveBeenCalled();
});
// 기능 : 실패 의도의 이전 Submit·Cancel은 수정 뒤 새 요청과 외부 초점을 변경하지 않는다.
it("ignores obsolete retry and preserves external notice focus", async () => {
  await app.choose(".company-tools select", "save-error"); await app.settle(); await app.input('[name=title]', "First"); await app.click(".company-save"); await app.settle();
  const retry = handler(app.element("form#personal-profile"), "onSubmit"), writes = vi.spyOn(store, "save"); await app.input('[name=title]', "Second"); await act(async () => retry({ preventDefault() {} })); expect(writes).not.toHaveBeenCalled();
  await app.click(".company-save"); await app.settle(); const outside = app.element(".company-account-nav a"); await act(async () => outside.focus()); await app.click('[aria-label="Dismiss account update"]'); expect(document.activeElement).toBe(outside);
});

// 기능 : 실패 조회의 Retry 진행·재실패·복구 동안 소유 초점만 현재 상태/제어로 이어진다.
it("keeps owned focus through read retry progress, repeated failure and recovery", async () => {
  await app.choose(".company-tools select", "read-error"); await app.settle();
  const original = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value = await original(...args); if (fail) throw new Error("repeat lookup failure"); return value; });
  await act(async () => app.element(".company-read-state button").focus()); await app.click(".company-read-state button");
  expect(document.activeElement).toBe(app.element('.company-read-state[role=status]'));
  await app.settle(); expect(document.activeElement).toBe(app.element(".company-read-state button"));
  fail = false; await app.click(".company-read-state button"); await app.settle(); expect(document.activeElement).toBe(app.element(".company-save"));
});
