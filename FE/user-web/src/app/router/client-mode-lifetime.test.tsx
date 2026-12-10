import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { PreviewError } from "@/features/preview";
import * as accounts from "@/features/account-settings";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const factory = accounts.createClientModeStore;
let store: ReturnType<typeof factory>;
// 기능 : StrictMode에서 실제 공급자가 읽는 저장소만 관찰한다.
beforeEach(() => { vi.spyOn(accounts, "createClientModeStore").mockImplementation((...args) => { const value = factory(...args), snapshot = value.getSnapshot; vi.spyOn(value, "getSnapshot").mockImplementation(() => { store = value; return snapshot(); }); return value; }); });
const app = setupPreviewApp("/app/settings/client-mode?keep=77#mode", true);
// 기능 : 현재 또는 보관된 이벤트를 렌더 전 호출해 동기 유효성을 검사한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event: unknown) => unknown>>)[key]![name]!; }
// 기능 : 실제 이력 변경 직후 이전 열기가 배경 초점을 움직이지 못하게 한다.
it("rejects previous entry before React cleans up a new history visit", async () => {
  const trigger = app.element(".client-mode-enable"), open = handler(trigger), focus = vi.spyOn(trigger, "focus");
  await act(async () => { const moving = router.navigate("/app/settings/client-mode?new=1#new"); open({}); await moving; });
  expect(focus).not.toHaveBeenCalled(); expect(document.querySelector("dialog")).toBeNull();
});
// 기능 : 재열린 게이트는 과거 닫기/안내 콜백과 독립적이다.
it("rejects old gate close and choose after reopening", async () => {
  await app.click(".client-mode-enable"); const close = handler(app.element('[aria-label="Close dialog"]')), choose = handler(app.element(".client-mode-choose"));
  await app.click('[aria-label="Close dialog"]'); await app.click(".client-mode-enable");
  await act(async () => { choose({}); close({}); });
  expect(app.element("#client-mode-boundary").textContent).toBe("Your account mode has not changed.");
});
// 기능 : 조합 종료 확정 입력은 진입이나 Business 안내를 실행하지 않는다.
it("blocks composition-end clicks at entry and within the gate", async () => {
  const trigger = app.element(".client-mode-enable");
  await act(async () => { trigger.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); trigger.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); trigger.click(); });
  expect(document.querySelector("dialog")).toBeNull(); await app.click(".client-mode-enable"); const choose = app.element(".client-mode-choose");
  await act(async () => { choose.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); choose.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); choose.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); choose.click(); });
  expect(app.element("#client-mode-boundary").textContent).not.toContain("currently unavailable");
  await app.click('[aria-label="Close dialog"]'); await app.click(".client-mode-enable"); await app.click(".client-mode-choose"); expect(app.element("#client-mode-boundary").textContent).toContain("currently unavailable");
});
// 기능 : 복구한 오류의 이전 Retry는 새 조회나 게이트 초기화를 만들지 않는다.
it("rejects recovered retries and prevents duplicate reads before rendering", async () => {
  await app.choose(".company-tools select", "read-error"); await app.settle(); const retry = handler(app.element(".company-read-state button")), reads = vi.spyOn(store, "read");
  await act(async () => { retry({}); retry({}); }); await app.settle(); expect(reads).toHaveBeenCalledTimes(1);
  await app.click(".client-mode-enable"); await act(async () => retry({})); await app.settle(); expect(reads).toHaveBeenCalledTimes(1); expect(document.querySelector("dialog")).not.toBeNull();
});
// 기능 : 데이터 없음/권한 제한은 실제 실패 재시도와 구분한다.
it("does not offer Retry for missing or denied records", async () => {
  for (const scenario of ["missing", "denied"]) { await app.choose(".company-tools select", scenario); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("unavailable"); expect(document.querySelector(".company-read-state button")).toBeNull(); }
});
// 기능 : 과거 URL 복구는 새 방문의 query/hash/state를 덮지 않는다.
it("rejects obsolete URL recovery after a different visit", async () => {
  await app.navigate("/app/settings/client-mode?mode=client&keep=old#old"); const recover = handler(app.element('[role="alert"] button'));
  await app.navigate("/app/settings/client-mode?keep=current#current"); await app.settle();
  await act(async () => recover({})); expect(router.state.location.search).toBe("?keep=current"); expect(router.state.location.hash).toBe("#current");
});

// 기능 : Retry 진행/재실패/복구는 소유 초점만 이동하고 외부 초점은 유지한다.
it("keeps owned focus through retry progress and repeated failure", async () => {
  await app.choose(".company-tools select", "read-error"); await app.settle();
  // 기능 : 현재 조회만 한 번 더 실패시켜 복구 단계를 분리한다.
  let failRead!: () => void;
  vi.spyOn(store, "read").mockImplementationOnce(() => new Promise((_, reject) => { failRead = () => reject(new PreviewError("read", "Repeated read failure")); }));
  await act(async () => app.element(".company-read-state button").focus()); await app.click(".company-read-state button");
  await app.waitFor(() => expect(document.activeElement).toBe(app.element('[role="status"].company-read-state')));
  await act(async () => failRead());
  await app.waitFor(() => expect(document.activeElement).toBe(app.element(".company-read-state button")));
  await app.click(".company-read-state button"); await app.waitFor(() => expect(document.activeElement).toBe(app.element(".client-mode-enable")));
  await app.click(".client-mode-enable"); await act(async () => app.element(".company-tools summary").focus()); await app.click('[aria-label="Close dialog"]'); expect(document.activeElement).toBe(app.element(".company-tools summary"));
});
// 기능 : 실제 조회 문맥이 바뀐 즉시 이전 게이트 진입과 시나리오 제어를 차단한다.
it("rejects old entry and scenario controls before context cleanup", async () => {
  const trigger = app.element(".client-mode-enable"), open = handler(trigger), change = handler(app.element(".company-tools select"), "onChange"), focus = vi.spyOn(trigger, "focus");
  await act(async () => { store.setScenario("denied"); open({}); change({ target: { value: "normal" } }); });
  expect(focus).not.toHaveBeenCalled(); expect(store.getSnapshot().scenario).toBe("denied"); await app.settle(); expect(document.querySelector("dialog")).toBeNull();
});
