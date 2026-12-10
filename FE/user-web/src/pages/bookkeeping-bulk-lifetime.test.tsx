import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { router } from "@/app/router/router";
import * as bookkeeping from "@/features/bookkeeping";
import { setupPreviewApp } from "@/test/preview-app";

const path = "/app/bookkeeping?tab=expenses&keep=bulk#origin";
const createStore = bookkeeping.createBookkeepingStore; const writes = vi.fn();
// 기능 : 저장 결과뿐 아니라 정리 전 시작된 이전 명령도 관찰한다.
beforeEach(function observe() { writes.mockClear(); vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation((...args) => { const store = createStore(...args); const bulk = store.bulkExpenses; vi.spyOn(store, "bulkExpenses").mockImplementation((...input) => { writes(); return bulk(...input); }); return store; }); });
const app = setupPreviewApp(path, true);
// 기능 : 실제 렌더의 이전 핸들러를 보관하여 수명 경계를 재현한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 현재 이름의 버튼만 선택한다.
function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === text); if (!node) throw new Error(`Missing ${text}`); return node; }
// 기능 : 선택한 한 비용의 분류 편집을 준비한다.
async function open() { await app.waitFor(() => expect(document.querySelector('[aria-label="Select expense Travel expenses"]')).not.toBeNull()); await app.click('[aria-label="Select expense Travel expenses"]'); await act(async () => { button("Edit Category").focus(); button("Edit Category").click(); }); }

// 기능 : 닫힌 메뉴의 이전 항목은 새 메뉴를 닫거나 선택 편집을 시작하지 않는다.
it("G65 rejects an old Edit Multiple action after reopening the menu", async () => {
  await app.waitFor(() => expect(document.querySelector('[aria-label="Select expense Travel expenses"]')).not.toBeNull()); await app.click('[aria-label="Expense options"]'); const edit = props(button("Edit Multiple")).onClick!; await app.click('[aria-label="Expense options"]'); await app.click('[aria-label="Expense options"]'); await act(async () => edit()); expect(document.querySelector(".ledger-bulk-bar")).toBeNull(); expect(app.element('[aria-label="Expense options"]').getAttribute("aria-expanded")).toBe("true");
});

// 기능 : 닫기·실제 같은 경로 이력·범위 교체 직후 이전 제출은 명령을 시작하지 않는다.
it.each(["close", "history", "scenario"])("G65 rejects stale submission immediately after %s", async boundary => {
  await open(); await act(async () => button("Personal").click()); const submit = props(app.element("dialog form")).onSubmit!;
  await act(async () => { if (boundary === "close") app.element('[aria-label="Close dialog"]').click(); if (boundary === "history") void router.navigate(path); if (boundary === "scenario") { const select = app.element<HTMLSelectElement>('[aria-label="Bookkeeping scenario"]'); select.value = "slow"; select.dispatchEvent(new Event("change", { bubbles: true })); } submit({ preventDefault() {} }); });
  expect(writes).not.toHaveBeenCalled();
});
// 기능 : 이전 닫기는 재열린 폼의 새 분류 초안을 폐기하지 않는다.
it("G65 ignores the previous close after reopening", async () => {
  await open(); const close = props(app.element('[aria-label="Close dialog"]')).onClick!; await app.click('[aria-label="Close dialog"]'); await act(async () => button("Edit Category").click()); await act(async () => button("Personal").click()); await act(async () => close()); expect(app.element('[aria-label="Bulk category"]').getAttribute("disabled")).not.toBeNull();
});
// 기능 : 렌더 전 선택값을 첫 snapshot에 넣고 중복/후속 입력을 거부한다.
it("G65 captures immediate kind changes and locks a single submission", async () => {
  await open(); const personal = props(button("Personal")).onClick!, business = props(button("Business")).onClick!, submit = props(app.element("dialog form")).onSubmit!;
  await act(async () => { personal(); submit({ preventDefault() {} }); business(); submit({ preventDefault() {} }); }); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); expect(writes).toHaveBeenCalledOnce(); await app.waitFor(() => expect(app.element('[data-expense-id$="travel"]').textContent).toContain("Personal"));
});
// 기능 : 연속 조합과 조합 종료/229 직후의 제출을 다음 유효 의도와 구분한다.
it("G65 defers composition-end and keyCode229 submission", async () => {
  await open(); await act(async () => button("Personal").click()); const form = app.element("dialog form");
  await act(async () => { form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); expect(writes).not.toHaveBeenCalled();
  await app.settle(20); await act(async () => { form.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); expect(writes).not.toHaveBeenCalled(); await app.settle(20); await act(async () => button("Update Category").click()); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
});
// 기능 : 빈 분류 오류를 실제 입력과 연결하고 바로 수정해 다시 실행한다.
it("G65 focuses and describes the invalid category", async () => {
  await open(); await act(async () => button("Update Category").click()); const field = app.element('[aria-label="Bulk category"]'); expect(document.activeElement).toBe(field); expect(field.getAttribute("aria-invalid")).toBe("true"); expect(document.getElementById(field.getAttribute("aria-describedby")!)?.textContent).toContain("Choose a category");
});
// 기능 : 취소한 선택 수명의 이전 체크·Cancel은 새 선택에 적용되지 않는다.
it("G65 rejects old selection controls after canceling and restarting", async () => {
  await open(); await app.click('[aria-label="Close dialog"]'); const cancel = props(button("Cancel editing")).onClick!; const toggle = props(app.element('[aria-label="Select expense Lunch"]')).onChange!;
  await act(async () => { cancel(); toggle(); }); expect(document.querySelector(".ledger-bulk-bar")).toBeNull(); await app.click('[aria-label="Select expense Prints"]'); await act(async () => cancel()); expect(app.element(".ledger-bulk-bar").textContent).toContain("1 expenses selected");
});
// 기능 : 성공 시 사라지는 모달의 초점만 복구하고 사용자의 외부 초점을 유지한다.
it("G65 preserves external focus while a bulk save completes", async () => {
  await open(); await act(async () => button("Personal").click()); await act(async () => { button("Update Category").click(); app.element(".app-track").focus(); }); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); await app.settle(50); expect(document.activeElement).toBe(app.element(".app-track"));
});
// 기능 : 모달이 렌더되기 전에도 이전 체크가 고정 선택을 바꾸지 못한다.
it("G65 locks selection immediately when opening the editor", async () => {
  await app.waitFor(() => expect(document.querySelector('[aria-label="Select expense Travel expenses"]')).not.toBeNull()); await app.click('[aria-label="Select expense Travel expenses"]'); const toggle = props(app.element('[aria-label="Select expense Lunch"]')).onChange!;
  await act(async () => { button("Edit Category").click(); toggle(); }); expect(app.element("dialog h2").textContent).toBe("Bulk Edit 1 Expenses"); await app.click('[aria-label="Close dialog"]'); expect(app.element(".ledger-bulk-bar").textContent).toContain("1 expenses selected");
});
