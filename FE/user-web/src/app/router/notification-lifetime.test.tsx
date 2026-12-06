import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as account from "@/features/account-settings";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";
const factory = account.createNotificationStore;
let store: ReturnType<typeof factory>;
// 기능 : StrictMode의 현재 알림 저장소를 관찰한다.
beforeEach(() => { vi.spyOn(account, "createNotificationStore").mockImplementation((...args) => { const value = factory(...args), read = value.read; vi.spyOn(value, "read").mockImplementation((...input) => { store = value; return read(...input); }); return value; }); });
const app = setupPreviewApp("/app/settings/notifications?keep=75#alerts", true);
// 기능 : 렌더 전 연속 입력과 보관된 제어를 실제 handler 경로로 실행한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event: unknown) => unknown>>)[key]![name]!; }
// 기능 : 최초 유효 전체 알림 입력과 타이머가 렌더 전 제출에 포함된다.
it("captures all consecutive changes once and preserves profile return context", async () => {
  const writes = vi.spyOn(store, "save"), submit = handler(app.element("#notification-preferences"), "onSubmit");
  await act(async () => { handler(app.element('[name=articles]'), "onChange")({ target: { checked: false } }); handler(app.element('[name=features]'), "onChange")({ target: { checked: false } }); handler(app.element('[name=timerMinutes]'), "onChange")({ target: { value: "480" } }); submit({ preventDefault() {} }); submit({ preventDefault() {} }); });
  await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile")); expect(writes).toHaveBeenCalledTimes(1); expect(writes.mock.calls[0]![1].draft).toMatchObject({ articles: false, features: false, tasks: true, app: true, subscription: true, timerMinutes: "480" }); expect(router.state.location.search).toBe("?keep=75"); expect(router.state.location.hash).toBe("#alerts");
});
// 기능 : 확정 후 조회 실패에는 저장을 재호출하거나 Profile로 먼저 이동하지 않는다.
it("recovers a committed notification lookup without another save", async () => {
  const writes = vi.spyOn(store, "save"), original = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value = await original(...args); if (fail && value.revision) throw new Error("notification readback failed"); return value; });
  await app.click('[name=articles]'); await app.click(".company-save"); await app.settle(); expect(app.element(".company-save").textContent).toBe("Retry notification lookup"); expect(router.state.location.pathname).toBe("/app/settings/notifications"); expect(app.element("[data-notification-revision]").dataset.notificationRevision).toBe("1");
  fail = false; await app.click(".company-save"); await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile")); expect(writes).toHaveBeenCalledTimes(1);
});
// 기능 : 이전 실제 방문의 입력·제출·권한 열기를 React 정리 전 거부한다.
it("rejects stale handlers before navigation cleanup", async () => {
  const writes = vi.spyOn(store, "save"), submit = handler(app.element("#notification-preferences"), "onSubmit"), edit = handler(app.element('[name=articles]'), "onChange"), open = handler(app.element(".notification-enable"));
  await act(async () => { const move = router.navigate("/app/settings/notifications?new=1"); edit({ target: { checked: false } }); submit({ preventDefault() {} }); open({}); await move; }); await app.settle();
  expect(writes).not.toHaveBeenCalled(); expect(app.element<HTMLInputElement>('[name=articles]').checked).toBe(true); expect(document.querySelector("dialog")).toBeNull();
});
// 기능 : 모의 권한 창의 조합 종료·중복 선택·이전 닫기와 상위 Save를 분리한다.
it("isolates nested IME and rejects old choices after reopening", async () => {
  const writes = vi.spyOn(store, "save"), desktop = vi.spyOn(store, "setDesktop"); await app.click('[name=articles]'); await app.click(".notification-enable");
  const dialog = app.element("dialog"), oldAllow = handler(app.element(".notification-permission-actions button")), oldClose = handler(app.element(".dialog__close"));
  await act(async () => { dialog.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); dialog.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); dialog.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); oldAllow({}); app.element("#notification-preferences").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  expect(writes).not.toHaveBeenCalled(); expect(desktop).not.toHaveBeenCalled(); await app.click(".dialog__close"); expect(document.activeElement).toBe(app.element(".notification-enable"));
  await app.click(".notification-enable"); await act(async () => { oldAllow({}); oldClose({}); }); expect(document.querySelector("dialog")).not.toBeNull(); expect(desktop).not.toHaveBeenCalled();
  await app.click(".notification-permission-actions button:nth-child(2)"); expect(store.getSnapshot().desktop).toBe("denied"); expect(app.element<HTMLInputElement>('[name=articles]').checked).toBe(false);
  await app.click(".company-save"); await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile")); expect(writes).toHaveBeenCalledTimes(1);
});
// 기능 : 현재 실패에만 Retry를 허용하고 독립 외부 초점을 보존한다.
it("consumes a read retry once and preserves external focus", async () => {
  await app.choose(".company-tools select", "read-error"); await app.settle(); const retry = handler(app.element(".company-read-state button")); await app.click(".company-read-state button"); const outside = app.element(".company-account-nav a"); await act(async () => outside.focus()); await app.settle();
  const count = vi.mocked(store.read).mock.calls.length; await act(async () => retry({})); expect(vi.mocked(store.read).mock.calls.length).toBe(count); expect(document.activeElement).toBe(outside);
});
// 기능 : 저장 확정 뒤 실패 조회 취소는 현재 revision을 보존하고 과거 Retry는 재저장하지 않는다.
it("preserves committed settings on cancel and invalidates the former retry", async () => {
  const writes = vi.spyOn(store, "save"), original = vi.mocked(store.read).getMockImplementation()!;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value = await original(...args); if (value.revision) throw new Error("lookup"); return value; });
  await app.click('[name=features]'); await app.click(".company-save"); await app.settle(); const retry = handler(app.element("#notification-preferences"), "onSubmit"); await app.click(".company-edit-actions button");
  expect(app.element<HTMLInputElement>('[name=features]').checked).toBe(false); expect(app.element("[data-notification-revision]").dataset.notificationRevision).toBe("1");
  await act(async () => retry({ preventDefault() {} })); expect(writes).toHaveBeenCalledTimes(1); expect(router.state.location.pathname).toBe("/app/settings/notifications");
});
// 기능 : 조합 중 권한 창을 닫아도 상위 저장이 가능하고 외부 초점은 보존한다.
it("clears modal composition on cancel without stealing outside focus", async () => {
  await app.click(".notification-enable"); const dialog = app.element("dialog"), outside = app.element(".company-account-nav a");
  await act(async () => { dialog.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); outside.focus(); }); await app.click(".dialog__close"); expect(document.activeElement).toBe(outside);
  await app.click('[name=tasks]'); await app.click(".company-save"); await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile"));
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
