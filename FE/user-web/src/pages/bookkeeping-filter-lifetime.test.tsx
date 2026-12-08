import { act } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";
import { router } from "@/app/router/router";
import * as bookkeeping from "@/features/bookkeeping";
import { ledgerScope } from "@/test/bookkeeping";
import { setupPreviewApp } from "@/test/preview-app";
const path = "/app/bookkeeping?tab=expenses&keep=filters#origin"; const createStore = bookkeeping.createBookkeepingStore; const reads = vi.fn();
// 기능 : 이전 Retry가 실제 선택지 조회를 다시 시작하는지 관찰한다.
beforeEach(function observe() { reads.mockClear(); failChoices = false; choicesGate = null; vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation((...args) => { const store = createStore(...args); const read = store.expenseChoices; vi.spyOn(store, "expenseChoices").mockImplementation((...input) => { activeStore = store; activeRuntime = args[0]; reads(); if (failChoices) { return Promise.reject(new Error("Choices unavailable")); } return read(...input).then(async value => { const gate = choicesGate; if (gate) { await gate.promise; input[1].throwIfAborted(); } return value; }); }); return store; }); });
let choicesGate: { promise: Promise<void> } | null = null;
let activeStore: ReturnType<typeof createStore>; let activeRuntime: Parameters<typeof createStore>[0]; let failChoices = false;
const app = setupPreviewApp(path, true);
// 기능 : 정리 이전의 실제 DOM 제어를 보관한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 필터 선택지가 준비된 목록을 기다린다.
async function ready() { await app.waitFor(() => expect(document.querySelector("[data-expense-id]")).not.toBeNull()); }
// 기능 : 렌더 전 최신 입력을 blur 확정에 반영한다.
it("G66 applies the latest input before the next render", async () => { await ready(); const input = props(app.element('[aria-label="Find an expense"]')); await act(async () => { input.onChange!({ target: { value: "Prints" } }); input.onBlur!(); }); expect(new URLSearchParams(router.state.location.search).get("eq")).toBe("Prints"); });
// 기능 : 조합 종료 및 229와 같은 구간의 blur를 유효한 확정과 구분한다.
it("G66 blocks composition-end and keyCode229 blur", async () => { await ready(); await app.input('[aria-label="Find an expense"]', "조합"); const node = app.element('[aria-label="Find an expense"]'); await act(async () => { node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); node.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); node.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); }); expect(router.state.location.search).not.toContain("eq="); await app.settle(20); await act(async () => { node.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })); node.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); }); expect(router.state.location.search).not.toContain("eq="); await app.settle(20); await act(async () => node.dispatchEvent(new FocusEvent("focusout", { bubbles: true }))); expect(new URLSearchParams(router.state.location.search).get("eq")).toBe("조합"); });
// 기능 : 닫힌 패널의 이전 제어가 새 패널·초안·외부 초점을 바꾸지 않는다.
it("G66 rejects previous panel close and input after reopening", async () => { await ready(); await app.click(".ledger-filter-top>button"); const close = props(app.element(".ledger-filter-close")).onClick!, change = props(app.element('[aria-label="Expense filter Max Amount"]')).onChange!; await app.click(".ledger-filter-close"); await app.click(".ledger-filter-top>button"); await app.input('[aria-label="Expense filter Max Amount"]', "22"); await act(async () => { app.element(".app-track").focus(); change({ target: { value: "old" } }); close({ detail: 1 }); }); expect(document.querySelector(".ledger-filter-panel")).not.toBeNull(); expect(app.element<HTMLInputElement>('[aria-label="Expense filter Max Amount"]').value).toBe("22"); expect(document.activeElement).toBe(app.element(".app-track")); });
// 기능 : 닫힌 달력의 이전 날짜는 같은 패널의 새 달력에 적용되지 않는다.
it("G66 rejects old calendar choices after reopening", async () => { await ready(); await app.click(".ledger-filter-top>button"); await app.click(".ledger-filter-grid>label button"); const day = props(app.element(".ledger-calendar-grid button")).onClick!; const close = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(b => b.textContent === "Close calendar")!; await act(async () => close.click()); await app.click(".ledger-filter-grid>label button"); await act(async () => day()); expect(router.state.location.search).not.toContain("from="); });
// 기능 : 같은 경로 새 이력 직후 이전 입력이 새 방문 초안에 유입되지 않는다.
it("G66 rejects stale input immediately after a new history entry", async () => { await ready(); const change = props(app.element('[aria-label="Find an expense"]')).onChange!; await act(async () => { void router.navigate(path); change({ target: { value: "old" } }); }); await act(async () => props(app.element('[aria-label="Find an expense"]')).onBlur!()); expect(router.state.location.search).not.toContain("eq="); expect(app.element<HTMLInputElement>('[aria-label="Find an expense"]').value).toBe(""); });
// 기능 : 정렬 복귀 예약은 사용자가 옮긴 외부 초점을 가로채지 않는다.
it("G66 preserves external focus after sorting", async () => { await ready(); await act(async () => { app.element('[data-ledger-result-control="sort-name"]').click(); app.element(".app-track").focus(); }); await app.settle(80); expect(document.activeElement).toBe(app.element(".app-track")); });
// 기능 : 복구된 선택지 조회의 이전 Retry는 새 요청을 시작하지 않는다.
it("G66 rejects the old choices retry after recovery", async () => { await ready(); failChoices = true; await app.choose('[aria-label="Bookkeeping scenario"]', "slow"); await app.waitFor(() => expect(Array.from(document.querySelectorAll("button")).some(b => b.textContent === "Retry filter choices")).toBe(true)); const retry = props(Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(b => b.textContent === "Retry filter choices")!).onClick!; await act(async () => { failChoices = false; retry(); }); await ready(); const count = reads.mock.calls.length; await act(async () => retry()); expect(reads).toHaveBeenCalledTimes(count); });

// 기능 : 실제 30개 저장 행에서 페이지 변경이 오류 초안·선택을 버리고 같은 ID 집합을 보존한다.
it("G66 pages stored expenses independently of invalid draft and stale selection", async () => {
  await ready(); const scope = ledgerScope(activeRuntime);
  await act(async () => { await Promise.all(Array.from({ length: 27 }, (_, i) => activeStore.createExpense(scope, { ...activeStore.initialExpenseDraft(), name: `Page ${i}`, amount: "1" }, `page-${i}`, new AbortController().signal))); });
  await app.waitFor(() => expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(25));
  const ids = Array.from(document.querySelectorAll<HTMLElement>("[data-expense-id]")).map(node => node.dataset.expenseId);
  await app.click('[aria-label="Select expense Lunch"]'); const oldToggle = props(app.element('[aria-label="Select expense Lunch"]')).onChange!;
  await app.click(".ledger-filter-top>button"); await app.input('[aria-label="Expense filter Max Amount"]', "unfinished");
  await act(async () => { app.element('[data-ledger-result-control="next"]').click(); oldToggle(); });
  await app.waitFor(() => expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(5));
  expect(document.querySelector(".ledger-bulk-bar")).toBeNull(); expect(router.state.location.search).not.toContain("emax="); expect(router.state.location.search).toContain("epage=2");
  expect(Array.from(document.querySelectorAll<HTMLElement>("[data-expense-id]")).every(node => !ids.includes(node.dataset.expenseId))).toBe(true);
  await app.navigate("/app/bookkeeping?tab=expenses&epage=999&keep=filters#origin"); expect(document.body.textContent).toContain("outside the current results"); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(0);
});


// 기능 : 현재 필터에 가장 가까운 QueryClient에서 선택지 읽기만 다시 시작한다.
function refetchCurrentChoices() {
  type Fiber = { memoizedProps?: { client?: QueryClient }; return?: Fiber | null };
  const node = app.element(".ledger-filter-host");
  let fiber = (node as unknown as Record<string, Fiber>)[Object.keys(node).find(key => key.startsWith("__reactFiber$"))!];
  while (fiber) {
    const client = fiber.memoizedProps?.client;
    if (client) return client.refetchQueries({ queryKey: ["ledger-filter-choices"] });
    fiber = fiber.return ?? undefined;
  }
  throw new Error("Current filter QueryClient missing");
}

// 기능 : 조회 중 적용 불가능한 선택을 막되 초안·닫기·복구 후 같은 값 선택은 보존한다.
it("B05 disables immediate filter controls during a pending read and preserves draft and close", async () => {
  await ready(); await app.click(".ledger-filter-top>button");
  await app.input('[aria-label="Expense filter Max Amount"]', "22");
  await app.click(".ledger-filter-grid>label button");
  const staleChange = props(app.element('[aria-label="Expense filter Currency"]')).onChange!;
  let release!: () => void;
  choicesGate = { promise: new Promise<void>(resolve => { release = resolve; }) };
  let pending!: Promise<void>;
  await act(async () => { pending = refetchCurrentChoices(); });
  await app.waitFor(() => expect(app.element('[aria-label="Expense filter Currency"]').matches(":disabled")).toBe(true));
  expect(app.element('[aria-label="Expense filter Category"]').matches(":disabled")).toBe(true);
  expect(app.element(".ledger-filter-grid>label button").matches(":disabled")).toBe(false);
  expect(app.element(".ledger-calendar-grid button").matches(":disabled")).toBe(true);
  expect(app.element(".ledger-range-picker aside button").matches(":disabled")).toBe(true);
  expect(app.element(".ledger-range-picker footer button:last-child").matches(":disabled")).toBe(false);
  expect(app.element('[aria-label="Expense filter Max Amount"]').matches(":disabled")).toBe(false);
  expect(app.element<HTMLInputElement>('[aria-label="Expense filter Max Amount"]').value).toBe("22");
  await act(async () => staleChange({ target: { value: "EUR" } }));
  expect(router.state.location.search).not.toContain("currency=");
  await app.click(".ledger-filter-close"); expect(document.querySelector(".ledger-filter-panel")).toBeNull();
  await act(async () => { choicesGate = null; release(); await pending; });
  await app.click(".ledger-filter-top>button"); await app.choose('[aria-label="Expense filter Currency"]', "EUR");
  expect(new URLSearchParams(router.state.location.search).get("currency")).toBe("EUR");
  expect(new URLSearchParams(router.state.location.search).get("keep")).toBe("filters");
  expect(router.state.location.hash).toBe("#origin");
});

// 기능 : 선택지 실패 때도 활성처럼 보이지 않으며 같은 조회 복구 뒤 기존 초안을 적용한다.
it("B05 keeps immediate filter controls disabled after read error until retry succeeds", async () => {
  await ready(); await app.click(".ledger-filter-top>button");
  await app.input('[aria-label="Expense filter Max Amount"]', "22");
  await act(async () => { failChoices = true; await refetchCurrentChoices(); });
  await app.waitFor(() => expect(Array.from(document.querySelectorAll("button")).some(button => button.textContent === "Retry filter choices")).toBe(true));
  expect(app.element('[aria-label="Expense filter Currency"]').matches(":disabled")).toBe(true);
  expect(app.element<HTMLInputElement>('[aria-label="Expense filter Max Amount"]').value).toBe("22");
  const retry = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(button => button.textContent === "Retry filter choices")!;
  await act(async () => { failChoices = false; retry.click(); });
  await app.waitFor(() => expect(app.element('[aria-label="Expense filter Currency"]').matches(":disabled")).toBe(false));
  await app.choose('[aria-label="Expense filter Currency"]', "USD");
  expect(new URLSearchParams(router.state.location.search).get("emax")).toBe("22");
});

// 기능 : 클릭이 버튼을 초점하지 않는 엔진도 실제 닫기 진입점으로 복귀하고 외부 프로그램 초점은 유지한다.
it("B05 restores pointer close focus without requiring native button focus", async () => {
  await ready(); await app.click(".ledger-filter-top>button"); await app.click(".ledger-filter-grid>label button");
  const outside = app.element("#main-content");
  await act(async () => { outside.focus(); app.element(".ledger-range-picker footer button:last-child").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })); });
  expect(document.activeElement).toBe(app.element(".ledger-filter-grid>label button"));
  await act(async () => { outside.focus(); app.element(".ledger-filter-close").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })); });
  expect(document.activeElement).toBe(app.element(".ledger-filter-top>button"));
  await app.click(".ledger-filter-top>button"); await app.click(".ledger-filter-grid>label button");
  await act(async () => { outside.focus(); app.element(".ledger-range-picker footer button:last-child").click(); });
  expect(document.activeElement).toBe(outside);
  await act(async () => app.element(".ledger-filter-close").click()); expect(document.activeElement).toBe(outside);
});

// 기능 : 미저장 날짜 오류를 두 기간 입력의 설명에 연결하고 수정 후 과거 오류 참조를 제거한다.
it("B05 describes invalid filter dates through the current error", async () => {
  await ready(); await app.click(".ledger-filter-top>button"); await app.click(".ledger-filter-grid>label button");
  await app.input('[aria-label="Expense start date"]', "invalid");
  await act(async () => props(app.element('[aria-label="Expense start date"]')).onBlur!());
  const error = app.element('[role="alert"]');
  for (const label of ["Expense start date", "Expense end date"]) expect(app.element(`[aria-label="${label}"]`).getAttribute("aria-describedby")).toBe(error.id);
  await app.input('[aria-label="Expense start date"]', "2024-02-01");
  expect(app.element('[aria-label="Expense start date"]').getAttribute("aria-describedby")).toBeNull();
});

// 기능 : 유효 날짜의 닫기 한 번이 blur 이동에 삼켜지지 않고 같은 클릭에서 날짜·문맥·복귀 초점을 확정한다.
it.each([["Expense start date", "from", "2024-02-01"], ["Expense end date", "to", "2024-02-29"]])("B05 closes a typed %s before applying its URL", async (label, key, value) => {
  await ready(); await app.click(".ledger-filter-top>button"); await app.click(".ledger-filter-grid>label button");
  const input = app.element<HTMLInputElement>(`[aria-label="${label}"]`);
  await act(async () => input.focus()); await app.input(`[aria-label="${label}"]`, value);
  const close = app.element(".ledger-range-picker footer button:last-child"), before = router.state.location;
  await act(async () => { const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }); close.dispatchEvent(down); if (!down.defaultPrevented) input.blur(); });
  expect(router.state.location).toEqual(before);
  await act(async () => close.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
  expect(document.querySelector(".ledger-range-picker")).toBeNull();
  expect(new URLSearchParams(router.state.location.search).get(key)).toBe(value);
  expect(new URLSearchParams(router.state.location.search).get("keep")).toBe("filters");
  expect(router.state.location.hash).toBe("#origin"); expect(router.state.location.state).toEqual(before.state);
  expect(document.activeElement).toBe(app.element(".ledger-filter-grid>label button"));
});

// 기능 : 조회 중 날짜 닫기는 적용을 만들지 않고 초안을 보존하며 이동 직후 이전 닫기는 새 방문을 건드리지 않는다.
it("B05 keeps pending date close local and rejects its callback after navigation", async () => {
  await ready(); await app.click(".ledger-filter-top>button"); await app.click(".ledger-filter-grid>label button");
  const input = app.element('[aria-label="Expense start date"]');
  await act(async () => input.focus()); await app.input('[aria-label="Expense start date"]', "2024-02-01");
  let release!: () => void; choicesGate = { promise: new Promise<void>(resolve => { release = resolve; }) };
  let pending!: Promise<void>; await act(async () => { pending = refetchCurrentChoices(); });
  await app.waitFor(() => expect(app.element('[aria-label="Expense filter Currency"]').matches(":disabled")).toBe(true));
  const close = app.element(".ledger-range-picker footer button:last-child"), oldClose = props(close).onClick!;
  await act(async () => { close.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 })); close.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })); });
  expect(router.state.location.search).not.toContain("from="); expect(document.querySelector(".ledger-range-picker")).toBeNull();
  await app.click(".ledger-filter-grid>label button"); expect(app.element<HTMLInputElement>('[aria-label="Expense start date"]').value).toBe("2024-02-01");
  await act(async () => { choicesGate = null; release(); await pending; });
  await act(async () => { void router.navigate(path); app.element(".app-track").focus(); oldClose({ detail: 1 }); });
  expect(router.state.location.search).not.toContain("from="); expect(document.activeElement).toBe(app.element(".app-track"));
});
