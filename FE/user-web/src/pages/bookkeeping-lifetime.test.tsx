import { act } from "react";
import { expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const path = "/app/bookkeeping?tab=categories&keep=1#ledger";
const app = setupPreviewApp(path, true);
// 기능 : 정리 전 전달될 수 있는 이전 React 이벤트를 보관한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 분류 진입 버튼을 실제로 활성화한다.
async function openCategory() { await app.waitFor(() => expect(document.querySelectorAll("[data-category-id]").length).toBeGreaterThan(0)); await act(async () => { const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === "New Category")!; button.focus(); button.click(); }); }
// 기능 : 이름과 색을 가진 유효한 분류 초안을 준비한다.
async function fillCategory() { await app.input('[aria-label="Category name"]', "Lifetime category"); await app.click('[aria-label="Color #f3322c"]'); }

// 기능 : 닫기·새 이력·범위 변경 직후 이전 제출은 저장을 시작하지 않는다.
it.each(["close", "history", "scenario"])("G63 rejects an old submission immediately after %s", async boundary => {
  await openCategory(); await fillCategory(); const submit = props(app.element("dialog form")).onSubmit!;
  await act(async () => {
    if (boundary === "close") app.element('[aria-label="Close dialog"]').click();
    if (boundary === "history") void router.navigate(path + "&visit=next");
    if (boundary === "scenario") { const select = app.element<HTMLSelectElement>('[aria-label="Bookkeeping scenario"]'); select.value = "slow"; select.dispatchEvent(new Event("change", { bubbles: true })); }
    submit({ preventDefault() {} });
  });
  await app.settle(1700); await app.navigate(path); await app.settle(600);
  expect(document.querySelector('[data-category-id*="created-"]')).toBeNull();
});
// 기능 : 이전 닫기가 새 모달의 초안을 폐기하지 못한다.
it("G63 ignores a previous close after reopening", async () => {
  await openCategory(); const close = props(app.element('[aria-label="Close dialog"]')).onClick!; await app.click('[aria-label="Close dialog"]');
  await openCategory(); await app.input('[aria-label="Category name"]', "New draft"); await act(async () => close());
  expect(app.element<HTMLInputElement>('[aria-label="Category name"]').value).toBe("New draft");
});
// 기능 : 조합 종료와 같은 이벤트 구간의 제출은 거부하고 다음 의도만 저장한다.
it("G63 defers composition-end submission", async () => {
  await openCategory(); await fillCategory();
  await act(async () => { const input = app.element('[aria-label="Category name"]'); input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); app.element("dialog form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await app.settle(600); expect(document.querySelector("dialog[open]")).not.toBeNull();
  await app.click("dialog [type=submit]"); await app.waitFor(() => expect(document.querySelectorAll('[data-category-id*="created-"]')).toHaveLength(1));
});
// 기능 : 렌더 전 연속 입력을 병합하고 첫 제출 후에는 snapshot을 고정한다.
it("G63 saves immediate edits once and locks the submitted snapshot", async () => {
  await openCategory(); const change = props(app.element('[aria-label="Category name"]')).onChange!;
  const color = props(app.element('[aria-label="Color #f3322c"]')).onClick!; const submit = props(app.element("dialog form")).onSubmit!;
  await act(async () => { change({ target: { value: "Immediate category" } }); color(); submit({ preventDefault() {} }); change({ target: { value: "Too late" } }); submit({ preventDefault() {} }); });
  await app.waitFor(() => expect(document.querySelectorAll('[data-category-id*="created-"]')).toHaveLength(1));
  expect(app.element('[data-category-id*="created-"]').textContent).toContain("Immediate category");
});
// 기능 : 첫 오류를 해당 필드와 연결하고 수정한 다음 검증 대상을 옮긴다.
it("G63 focuses and describes the first invalid field", async () => {
  await openCategory(); await app.click("dialog [type=submit]"); await app.settle(50);
  const name = app.element('[aria-label="Category name"]'); expect(document.activeElement).toBe(name); expect(name.getAttribute("aria-invalid")).toBe("true"); expect(document.getElementById(name.getAttribute("aria-describedby")!)?.textContent).toContain("name");
  await app.input('[aria-label="Category name"]', "Choose color"); await app.click("dialog [type=submit]"); await app.settle(50);
  expect(document.activeElement?.closest(".ledger-palette")).not.toBeNull();
});

// 기능 : 실패한 옛 설정의 Cancel·Retry가 새 설정 요청을 취소하거나 다시 시작하지 못한다.
it("G63 isolates preference retries and cancellation by intent", async () => {
  await app.choose('[aria-label="Bookkeeping scenario"]', "write-error"); await app.settle(600); await app.click(".ledger-personal input");
  await app.waitFor(() => expect(document.querySelector(".ledger-categories [role=alert]")).not.toBeNull());
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".ledger-categories [role=alert] button"));
  const retry = props(buttons[0]!).onClick!; const cancel = props(buttons[1]!).onClick!;
  await act(async () => cancel()); await act(async () => { app.element(".ledger-personal input").click(); cancel(); retry(); });
  await app.waitFor(() => expect(app.element<HTMLInputElement>(".ledger-personal input").checked).toBe(false));
  await act(async () => retry()); await app.settle(300); expect(document.querySelector(".ledger-categories [role=alert]")).toBeNull();
});
// 기능 : 이동 직후 이전 탭·복구된 조회의 Retry는 새로운 이력이나 조회를 만들지 않는다.
it("G63 rejects stale navigation and a recovered read retry", async () => {
  const oldTab = props(app.element(".ledger-tabs button")).onClick!;
  await act(async () => { const move = router.navigate("/app/bookkeeping?tab=income&keep=next#current"); oldTab(); await move; });
  expect(router.state.location.search).toContain("tab=income"); expect(router.state.location.hash).toBe("#current");
  await app.choose('[aria-label="Bookkeeping scenario"]', "read-error"); await app.waitFor(() => expect(document.querySelector(".ledger-body>div[role=alert] button")).not.toBeNull());
  const retry = props(app.element(".ledger-body>div[role=alert] button")).onClick!; await act(async () => retry()); await app.settle(600);
  await act(async () => retry()); expect(document.body.textContent).not.toContain("Loading bookkeeping…");
});

// 기능 : 같은 이름의 다음 성공 안내는 이전 닫기에 영향받지 않고 외부 초점도 유지한다.
it("G63 keeps a new success notice and external focus independent", async () => {
  await openCategory(); await fillCategory(); await app.click("dialog [type=submit]"); await app.waitFor(() => expect(document.querySelector(".ledger-category-notice")).not.toBeNull());
  const dismiss = props(app.element('[aria-label="Dismiss bookkeeping notice"]')).onClick!;
  await openCategory(); await fillCategory(); await app.click("dialog [type=submit]"); await app.waitFor(() => expect(document.querySelectorAll('[data-category-id*="created-"]')).toHaveLength(2));
  const outside = app.element(".app-track"); await act(async () => { outside.focus(); dismiss(); });
  expect(document.querySelector(".ledger-category-notice")).not.toBeNull(); expect(document.activeElement).toBe(outside);
  const currentDismiss = props(app.element('[aria-label="Dismiss bookkeeping notice"]')).onClick!; await act(async () => currentDismiss());
  expect(document.querySelector(".ledger-category-notice")).toBeNull(); expect(document.activeElement).toBe(outside);
});
// 기능 : 기간 확정의 예약 초점이 새 방문에서 사용자가 옮긴 초점을 빼앗지 않는다.
it("G63 preserves external focus after a currency navigation", async () => {
  await app.navigate("/app/bookkeeping?tab=overview"); await app.settle(600);
  await act(async () => { const currency = app.element<HTMLSelectElement>('[aria-label="Overview currency"]'); currency.value = "EUR"; currency.dispatchEvent(new Event("change", { bubbles: true })); app.element(".app-track").focus(); });
  await app.settle(100); expect(document.activeElement).toBe(app.element(".app-track")); expect(router.state.location.search).toContain("currency=EUR");
});
