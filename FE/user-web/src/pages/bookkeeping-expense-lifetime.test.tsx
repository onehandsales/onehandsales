import { act } from "react";
import { expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const path = "/app/bookkeeping?tab=expenses&keep=1#ledger";
const app = setupPreviewApp(path, true);
// 기능 : 정리 전 전달될 수 있는 React 이벤트를 보관한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 현재 비용 생성 폼과 프로젝트 선택지 준비를 기다린다.
async function openExpense() { await app.waitFor(() => expect(Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === "New Expense")?.disabled).toBe(false)); await act(async () => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === "New Expense")!.click()); await app.waitFor(() => expect(app.element<HTMLButtonElement>('dialog [type="submit"]').disabled).toBe(false)); }
// 기능 : 유효한 비용 초안을 준비한다.
async function fill() { await app.input('[aria-label="Expense name"]', "Lifetime expense"); await app.input('[aria-label="Expense amount"]', "125"); }

// 기능 : 이전 닫기가 재열린 비용 폼에 적용되지 않는다.
it("G64 ignores a previous close after reopening", async () => {
  await openExpense(); const close = props(app.element('[aria-label="Close dialog"]')).onClick!; await app.click('[aria-label="Close dialog"]');
  await openExpense(); await fill(); await act(async () => close()); expect(app.element<HTMLInputElement>('[aria-label="Expense name"]').value).toBe("Lifetime expense");
});
// 기능 : 같은 이벤트 구간의 연속 입력을 최초 제출 snapshot에 모두 담는다.
it("G64 saves immediate edits once and locks the first snapshot", async () => {
  await openExpense(); const name = props(app.element('[aria-label="Expense name"]')).onChange!; const amount = props(app.element('[aria-label="Expense amount"]')).onChange!; const submit = props(app.element("dialog form")).onSubmit!;
  await act(async () => { name({ target: { value: "Immediate expense" } }); amount({ target: { value: "125.25" } }); submit({ preventDefault() {} }); name({ target: { value: "Too late" } }); submit({ preventDefault() {} }); });
  await app.waitFor(() => expect(document.querySelectorAll('[data-expense-id*="created-"]')).toHaveLength(1)); expect(app.element('[data-expense-id*="created-"]').textContent).toContain("Immediate expense"); expect(app.element('[data-expense-id*="created-"]').textContent).toContain("125.25");
});
// 기능 : 조합 종료 직후 암묵적 제출과 229 Enter를 저장 의도로 해석하지 않는다.
it("G64 defers composition-end and keyCode229 submission", async () => {
  await openExpense(); await fill();
  await act(async () => { const input = app.element('[aria-label="Expense name"]'); input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); app.element("dialog form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await app.settle(500); expect(document.querySelector("dialog[open]")).not.toBeNull();
  await act(async () => { app.element('[aria-label="Expense name"]').dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter", keyCode: 229, cancelable: true })); app.element("dialog form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await app.settle(500); expect(document.querySelector("dialog[open]")).not.toBeNull(); await app.click('dialog [type="submit"]'); await app.waitFor(() => expect(document.querySelectorAll('[data-expense-id*="created-"]')).toHaveLength(1));
});
// 기능 : 첫 검증 오류의 필드 초점과 설명을 연결한다.
it("G64 focuses and describes the first invalid field", async () => {
  await openExpense(); await app.click('dialog [type="submit"]'); const name = app.element('[aria-label="Expense name"]'); expect(document.activeElement).toBe(name); expect(name.getAttribute("aria-invalid")).toBe("true"); expect(document.getElementById(name.getAttribute("aria-describedby")!)?.textContent).toContain("name");
  await app.input('[aria-label="Expense name"]', "Amount needed"); await app.click('dialog [type="submit"]'); expect(document.activeElement).toBe(app.element('[aria-label="Expense amount"]'));
});
// 기능 : 실제 이동 또는 닫기 직후의 이전 저장을 차단한다.
it.each(["close", "history", "scenario"])("G64 rejects submission immediately after %s", async boundary => {
  await openExpense(); await fill(); const submit = props(app.element("dialog form")).onSubmit!;
  await act(async () => { if (boundary === "close") app.element('[aria-label="Close dialog"]').click(); if (boundary === "history") void router.navigate(path + "&visit=next"); if (boundary === "scenario") { const select = app.element<HTMLSelectElement>('[aria-label="Bookkeeping scenario"]'); select.value = "slow"; select.dispatchEvent(new Event("change", { bubbles: true })); } submit({ preventDefault() {} }); });
  await app.settle(1700); await app.navigate(path); await app.settle(600); expect(document.querySelector('[data-expense-id*="created-"]')).toBeNull();
});

// 기능 : 전역 저장도 기존 기간·통화·검색·hash·state를 바꾸지 않고 ID로 결과를 연다.
it("G64 preserves existing filters and return context after global creation", async () => {
  await act(async () => router.navigate("/app/bookkeeping?tab=expenses&from=2024-01-01&to=2024-02-06&currency=EUR&eq=unmatched&keep=global&create=expense#origin", { state: { audit: "preserved" } }));
  await app.waitFor(() => expect(app.element<HTMLButtonElement>('dialog [type="submit"]').disabled).toBe(false)); await fill(); await app.input('[aria-label="Expense date"]', "2026-12-05");
  await app.click('dialog [type="submit"]'); await app.waitFor(() => expect(document.querySelector("[data-saved-expense-id]")).not.toBeNull());
  const params = new URLSearchParams(router.state.location.search); expect(Object.fromEntries(params)).toMatchObject({ from: "2024-01-01", to: "2024-02-06", currency: "EUR", eq: "unmatched", keep: "global" }); expect(params.has("create")).toBe(false); expect(router.state.location.hash).toBe("#origin"); expect(router.state.location.state).toEqual({ audit: "preserved" });
  const back = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === "Back to expenses")!; await act(async () => { back.click(); app.element(".app-track").focus(); }); await app.settle(200); expect(document.activeElement).toBe(app.element(".app-track")); expect(document.querySelector('[data-expense-id*="created-"]')).toBeNull();
});
// 기능 : 개인 비용 숨김은 저장 성공과 구분해 알리고 실제 ID 조회는 허용한다.
it("G64 explains hidden personal expenses without changing the inclusion preference", async () => {
  await app.navigate("/app/bookkeeping?tab=categories"); await app.settle(500); const option = app.element<HTMLInputElement>(".ledger-personal input"); if (option.checked) await app.click(".ledger-personal input"); await app.settle(500);
  await app.navigate(path); await openExpense(); await fill(); await act(async () => Array.from(document.querySelectorAll<HTMLButtonElement>("dialog button")).find(row => row.textContent === "Personal")!.click()); await app.click('dialog [type="submit"]');
  await app.waitFor(() => expect(document.querySelector(".ledger-expense-notice")).not.toBeNull()); expect(app.element(".ledger-expense-notice").textContent).toContain("Personal expenses are currently hidden"); expect(document.querySelector('[data-expense-id*="created-"]')).toBeNull(); await act(async () => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === "View expense")!.click()); await app.waitFor(() => expect(document.querySelector("[data-saved-expense-id]")).not.toBeNull()); expect(app.element("dialog").textContent).toContain("Personal");
});

// 기능 : 작업에서 전역 비용 생성 뒤 이전 객체 팝업을 동시에 열지 않고 원래 이력으로 돌아온다.
it("G64 preserves the task origin without reopening it over the saved expense", async () => {
  const origin = "/app/tasks?task=studio-a%3Atask-initial-chat-2&keep=task#origin"; await app.navigate(origin);
  await app.navigate(origin.replace("#", "&create=expense#")); await app.waitFor(() => expect(app.element<HTMLButtonElement>('.ledger-expense-dialog [type="submit"]').disabled).toBe(false)); await fill(); await app.click('.ledger-expense-dialog [type="submit"]');
  await app.waitFor(() => expect(document.querySelector("[data-saved-expense-id]")).not.toBeNull()); expect(document.querySelectorAll("dialog[open]")).toHaveLength(1); expect(new URLSearchParams(router.state.location.search).has("task")).toBe(false); expect(router.state.location.state.expenseCreateOrigin.search).toContain("task=studio-a%3Atask-initial-chat-2");
  await act(async () => router.navigate(-1)); expect(router.state.location.pathname).toBe("/app/tasks"); expect(router.state.location.hash).toBe("#origin"); expect(new URLSearchParams(router.state.location.search).get("task")).toBe("studio-a:task-initial-chat-2");
});

// 기능 : 분류 해제의 초점·Business 초안과 숨긴 반복값은 저장 원본과 분리한다.
it("G64 preserves business and hidden recurrence drafts across switches", async () => {
  await openExpense(); await fill(); await app.choose('[aria-label="Expense category"]', "studio-a:ledger-category:advertising"); await act(async () => { const clear = app.element('[aria-label="Clear expense category"]'); clear.focus(); clear.click(); }); expect(document.activeElement).toBe(app.element('[aria-label="Expense category"]')); expect(app.element<HTMLSelectElement>('[aria-label="Expense category"]').value).toBe("");
  await app.choose('[aria-label="Expense category"]', "studio-a:ledger-category:advertising"); await app.choose('[aria-label="Expense project"]', "studio-a:team-project-2");
  for (const kind of ["Personal", "Business"]) await act(async () => Array.from(document.querySelectorAll<HTMLButtonElement>("dialog button")).find(row => row.textContent === kind)!.click()); expect(app.element<HTMLSelectElement>('[aria-label="Expense category"]').value).toBe("studio-a:ledger-category:advertising"); expect(app.element<HTMLSelectElement>('[aria-label="Expense project"]').value).toBe("studio-a:team-project-2");
  const recurring = Array.from(document.querySelectorAll<HTMLLabelElement>("dialog label")).find(row => row.textContent === "Recurring Expense")!.querySelector<HTMLInputElement>("input")!;
  await act(async () => recurring.click()); await app.input('[aria-label="Repeat interval"]', "30"); await app.choose('[aria-label="Repeat unit"]', "days"); await act(async () => recurring.click()); await act(async () => recurring.click()); expect(app.element<HTMLInputElement>('[aria-label="Repeat interval"]').value).toBe("30"); await act(async () => recurring.click());
  await app.click('dialog [type="submit"]'); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); await act(async () => Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === "View expense")!.click()); await app.waitFor(() => expect(document.querySelector("[data-saved-expense-id]")).not.toBeNull()); expect(app.element("dialog").textContent).toContain("Not recurring");
});
