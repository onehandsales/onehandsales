import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as bookkeeping from "@/features/bookkeeping";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
import { ledgerScope, signal } from "@/test/bookkeeping";
import { emptyExpenseFilters } from "@/features/bookkeeping/model/expense-filters";
import { ledgerOverview } from "@/features/bookkeeping/model/ledger-overview";
import type { LedgerPeriod } from "@/features/bookkeeping/model/bookkeeping-types";

const factory = bookkeeping.createBookkeepingStore, attempts = vi.fn(), reads = vi.fn();
let ledger: ReturnType<typeof factory>, dependencies: Parameters<typeof factory>, failStatus = false;
// 기능 : 실제 은행 시도·조회와 공급자를 관찰하고 저장 후 읽기 실패만 별도 주입한다.
beforeEach(function observe() { attempts.mockClear(); reads.mockClear(); failStatus = false; vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation((...args) => { const store = factory(...args), proceed = store.continueBank, read = store.readBankStatus; vi.spyOn(store, "continueBank").mockImplementation((...input) => { attempts(); return proceed(...input); }); vi.spyOn(store, "readBankStatus").mockImplementation((...input) => { reads(); ledger = store; dependencies = args; if (failStatus) { failStatus = false; return Promise.reject(new Error("Bank status preview unavailable")); } return read(...input); }); return store; }); });
const path = "/app/bookkeeping?tab=expenses&bank=connect&keep=bank#origin", app = setupPreviewApp(path, true);
// 기능 : React 정리 전 호출되는 이전 제어를 보관한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 현재 은행 상태가 준비된 뒤 소개만 연다.
async function open() { await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").getAttribute("aria-disabled")).not.toBe("true")); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); await app.click(".ledger-bank-card button"); expect(document.querySelector("dialog")).not.toBeNull(); }
// 기능 : 소개 종료의 이전 닫기는 재열린 모달과 외부 초점을 변경하지 않는다.
it("G70 rejects old Close after reopening", async () => { await open(); const close = props(app.element('[aria-label="Close dialog"]')).onClick!; await app.click('[aria-label="Close dialog"]'); await open(); await act(async () => { app.element(".app-track").focus(); close(); }); expect(document.querySelector("dialog")).not.toBeNull(); expect(document.activeElement === app.element(".app-track")).toBe(true); expect(attempts).not.toHaveBeenCalled(); });
// 기능 : 닫기 직후 정리 전과 새 소개에서 이전 Continue는 시도를 만들지 않는다.
it("G70 rejects Continue immediately after close and after reopening", async () => { await open(); const proceed = props(app.element(".ledger-plaid-action")).onClick!, close = props(app.element('[aria-label="Close dialog"]')).onClick!; await act(async () => { close(); proceed(); }); expect(attempts).not.toHaveBeenCalled(); await open(); await act(async () => proceed()); expect(attempts).not.toHaveBeenCalled(); });
// 기능 : 실제 이력·시나리오 변경 직후 이전 Continue는 새 상태를 변경하지 않는다.
it.each(["history", "scenario"])("G70 rejects Continue before cleanup after %s", async mode => { await open(); const proceed = props(app.element(".ledger-plaid-action")).onClick!; await act(async () => { if (mode === "history") void router.navigate(path); else { const select = app.element<HTMLSelectElement>('[aria-label="Bookkeeping scenario"]'); select.value = "slow"; select.dispatchEvent(new Event("change", { bubbles: true })); } proceed(); }); expect(attempts).not.toHaveBeenCalled(); expect(document.querySelector("dialog")).toBeNull(); });
// 기능 : 이전 소개 열기 콜백은 현재 방문의 모달이나 외부 초점을 바꾸지 않는다.
it("G70 rejects old Open immediately after history", async () => { await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); const node = app.element(".ledger-bank-card button"), click = props(node).onClick!, focus = vi.spyOn(node, "focus"); await act(async () => { void router.navigate(path); click(); }); expect(focus).not.toHaveBeenCalled(); });
// 기능 : 실제 복구 뒤 이전 조회 Retry는 추가 읽기나 초점 이동을 만들지 않는다.
it("G70 rejects a recovered read Retry and preserves external focus", async () => { await app.choose('[aria-label="Bookkeeping scenario"]', "read-error"); await app.waitFor(() => expect(document.querySelector(".ledger-bank-status button")).not.toBeNull()); const node = app.element(".ledger-bank-status button"), retry = props(node).onClick!; await act(async () => { app.element(".app-track").focus(); retry(); }); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); expect(document.activeElement === app.element(".app-track")).toBe(true); const count = reads.mock.calls.length; await act(async () => retry()); expect(reads).toHaveBeenCalledTimes(count); expect(document.activeElement === app.element(".app-track")).toBe(true); });
// 기능 : 조합 종료 직후 Enter와 229 뒤 클릭은 가상 시도를 만들지 않는다.
it("G70 guards composition end and 229 before Continue", async () => { await open(); const content = app.element(".ledger-plaid-content"), node = app.element(".ledger-plaid-action"), proceed = props(node).onClick!; await act(async () => { content.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); content.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); proceed(); }); expect(attempts).not.toHaveBeenCalled(); await app.settle(20); await act(async () => { node.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })); proceed(); }); expect(attempts).not.toHaveBeenCalled(); });
// 기능 : 외부로 옮긴 초점에서 수락된 Continue도 완료 때 초점을 가져오지 않는다.
it("G70 preserves external focus through an accepted attempt", async () => { await open(); const proceed = props(app.element(".ledger-plaid-action")).onClick!; await act(async () => { app.element(".app-track").focus(); proceed(); }); await app.waitFor(() => expect(document.querySelector("dialog")?.textContent).toContain("authentication is currently unavailable")); expect(document.activeElement === app.element(".app-track")).toBe(true); });

// 기능 : 이전 실패 단계의 Retry는 복구 결과를 다시 실행하거나 초점을 옮기지 않는다.
it("G70 rejects an obsolete attempt Retry", async () => { await app.choose('[aria-label="Bookkeeping scenario"]', "write-error"); await open(); await app.click(".ledger-plaid-action"); await app.waitFor(() => expect(app.element(".ledger-plaid-action").textContent).toBe("Retry connection")); const retry = props(app.element(".ledger-plaid-action")).onClick!; await app.click(".ledger-plaid-action"); await app.waitFor(() => expect(app.element("dialog").textContent).toContain("authentication is currently unavailable")); const count = attempts.mock.calls.length; await act(async () => { app.element(".app-track").focus(); retry(); }); expect(attempts).toHaveBeenCalledTimes(count); expect(document.activeElement === app.element(".app-track")).toBe(true); });
// 기능 : 앞선 조합 종료 예약은 새 조합의 잠금을 해제하지 않는다.
it("G70 preserves a consecutive active composition", async () => { await open(); const content = app.element(".ledger-plaid-content"); await act(async () => { content.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); content.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); content.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); }); await app.settle(20); await app.click(".ledger-plaid-action"); expect(attempts).not.toHaveBeenCalled(); });
// 기능 : 이전 복귀 링크는 새 이력의 query·hash를 덮어쓰지 않는다.
it("G70 rejects an old Back link immediately after history", async () => { const back = app.element(".ledger-bank-nav a"); await act(async () => { void router.navigate(path.replace("keep=bank", "keep=new")); back.click(); }); expect(router.state.location.search).toContain("bank=connect"); expect(router.state.location.search).toContain("keep=new"); });
// 기능 : 이전 비용 진입 링크가 새 Overview 방문을 은행 소개로 덮어쓰지 않는다.
it("G70 rejects an old expense entry immediately after history", async () => { await app.navigate("/app/bookkeeping?tab=expenses"); await app.waitFor(() => expect(document.querySelector("[data-bank-entry]")).not.toBeNull()); const node = app.element("[data-bank-entry]"); await act(async () => { void router.navigate("/app/bookkeeping?tab=overview&keep=new#new"); node.click(); }); expect(router.state.location.search).toBe("?tab=overview&keep=new"); expect(router.state.location.hash).toBe("#new"); });
// 기능 : 비용 복귀 뒤 예약된 초점은 사용자가 밖으로 옮긴 초점을 보존한다.
it("G70 preserves external focus after returning to Expenses", async () => { await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); await act(async () => { app.element(".ledger-bank-nav a").click(); app.element(".app-track").focus(); }); await app.waitFor(() => expect(document.querySelector("[data-bank-entry]")).not.toBeNull()); await app.settle(30); expect(document.activeElement === app.element(".app-track")).toBe(true); });

// 기능 : 현재 공급자의 실제 읽기를 React 갱신과 함께 기다린다.
async function inspect<T>(operation: () => Promise<T>) { let value!: T; await act(async () => { value = await operation(); }); return value; }
// 기능 : 정상 분류 publish는 진행 시도를 폐기하지 않고 장부·CSV·집계·복귀 문맥을 보존한다.
it("G70 final connection keeps a pending attempt through normal ledger publish", async () => {
  await open(); const scope = ledgerScope(dependencies[0]); const before = await inspect(() => ledger.read(scope, signal()));
  const csv = await inspect(() => ledger.prepareExpenseExport(scope, emptyExpenseFilters, "g70-final-csv", signal()));
  let categoryId = "";
  await act(async () => { const save = ledger.createCategory(scope, { name: "Bank connection category", color: "#f3322c" }, "g70-final-category", signal()); await new Promise(resolve => setTimeout(resolve, 60)); app.element(".ledger-plaid-action").click(); categoryId = (await save).id; });
  expect(document.querySelector("dialog")?.textContent).toContain("Preparing connection…");
  await app.waitFor(() => expect(document.querySelector("dialog")?.textContent).toContain("authentication is currently unavailable"));
  const id = app.element("[data-bank-attempt]").getAttribute("data-bank-attempt"); expect(attempts).toHaveBeenCalledTimes(1); await app.click('[aria-label="Close dialog"]');
  await app.waitFor(() => expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBe(id));
  const after = await inspect(() => ledger.read(scope, signal())); expect(after.expenses).toEqual(before.expenses); expect(after.incomes).toEqual(before.incomes); expect(after.includePersonal).toBe(before.includePersonal); expect(after.categories).toHaveLength(before.categories.length + 1);
  expect(await inspect(() => ledger.readExpenseExport(scope, "g70-final-csv", signal()))).toEqual(csv);
  const period: LedgerPeriod = { from: "2024-01-01", to: "2024-02-06", currency: "USD" };
  const totals = ledgerOverview(after, period); expect(totals.groups.flatMap(group => group.categories).find(category => category.id === categoryId)?.minor).toBe(0);
  expect({ ...totals, groups: totals.groups.map(group => ({ ...group, categories: group.categories.filter(category => category.id !== categoryId) })) }).toEqual(ledgerOverview(before, period));
  await app.click(".ledger-bank-nav a"); await app.waitFor(() => expect(document.querySelector("[data-bank-entry]")).not.toBeNull()); expect(router.state.location.search).toContain("keep=bank"); expect(router.state.location.hash).toBe("#origin");
});
// 기능 : 저장 후 조회 실패·로그아웃은 시도를 다시 실행하지 않고 Reset만 종료 시도 메모리를 비운다.
it("G70 final connection preserves a committed attempt across read failure and session changes", async () => {
  await open(); await app.click(".ledger-plaid-action"); await app.waitFor(() => expect(document.querySelector("dialog")?.textContent).toContain("authentication is currently unavailable"));
  const id = app.element("[data-bank-attempt]").getAttribute("data-bank-attempt"); failStatus = true; await app.click('[aria-label="Close dialog"]');
  await app.waitFor(() => expect(document.querySelector(".ledger-bank-status button")).not.toBeNull()); expect(document.body.textContent).toContain("Bank status preview unavailable");
  await app.click(".ledger-bank-status button"); await app.waitFor(() => expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBe(id)); expect(attempts).toHaveBeenCalledTimes(1);
  const runtime = dependencies[0]; await act(async () => runtime.setSession(null)); await act(async () => runtime.setSession("preview-a")); await app.navigate(path);
  await app.waitFor(() => expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBe(id));
  await act(async () => { runtime.reset(); runtime.setSession("preview-a"); }); await app.navigate(path);
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBeNull(); expect(attempts).toHaveBeenCalledTimes(1);
});

// 기능 : 소개 닫기 후 상태 조회 실패는 소유한 복귀 초점만 Retry로 이어 주고 외부 초점은 보존한다.
it.each([false, true])("G70 extra review restores failed close read focus, external=%s", async external => {
  await open(); failStatus = true;
  await act(async () => { app.element(external ? ".app-track" : '[aria-label="Close dialog"]').focus(); app.element('[aria-label="Close dialog"]').click(); });
  await app.waitFor(() => expect(document.querySelector(".ledger-bank-status button")).not.toBeNull());
  expect(document.activeElement === app.element(external ? ".app-track" : ".ledger-bank-status button")).toBe(true);
  expect(attempts).not.toHaveBeenCalled();
});

// 기능 : 빈 안내에서 진입한 방문은 복귀 조회를 기다려 같은 진입점으로만 초점을 돌린다.
it.each([false, true])("G70 extra review restores empty entry after pending reads, external=%s", async external => {
  await app.navigate("/app/bookkeeping?tab=expenses&keep=empty#origin"); await app.choose('[aria-label="Bookkeeping scenario"]', "empty");
  await app.waitFor(() => expect(document.querySelector('[data-bank-entry="empty"]')).not.toBeNull()); await app.click('[data-bank-entry="empty"]');
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false));
  // 연결 원본의 publish로 장부 문맥은 유지한 채 조회만 새로 시작한다.
  const context = ledger.getSnapshot().contextRevision;
  await act(async () => dependencies[1].setScenario("normal"));
  expect(ledger.getSnapshot().contextRevision).toBe(context);
  await act(async () => { app.element(".ledger-bank-nav a").focus(); app.element(".ledger-bank-nav a").click(); if (external) app.element(".app-track").focus(); });
  await app.waitFor(() => expect(document.querySelector('[data-bank-entry="empty"]')).not.toBeNull()); await app.settle(40);
  expect(document.activeElement === app.element(external ? ".app-track" : '[data-bank-entry="empty"]')).toBe(true);
  expect(router.state.location.search).toContain("keep=empty"); expect(router.state.location.hash).toBe("#origin"); expect(attempts).not.toHaveBeenCalled();
});

// 기능 : 닫기 이후 재조회 중 옮긴 외부 초점은 늦은 실패에서도 유지된다.
it("G70 extra review preserves focus moved during the close read", async () => {
  await open(); vi.spyOn(ledger, "readBankStatus").mockImplementationOnce(async () => { await new Promise(resolve => setTimeout(resolve, 200)); throw new Error("Delayed bank status failure"); });
  await act(async () => { app.element('[aria-label="Close dialog"]').focus(); app.element('[aria-label="Close dialog"]').click(); });
  expect(document.activeElement === app.element(".ledger-bank-status")).toBe(true);
  await act(async () => app.element(".app-track").focus());
  await app.waitFor(() => expect(document.querySelector(".ledger-bank-status button")).not.toBeNull());
  expect(document.activeElement === app.element(".app-track")).toBe(true); expect(attempts).not.toHaveBeenCalled();
});

// 기능 : 비용 복귀 조회를 기다리던 초점 의도는 같은 경로의 새 이력에 적용되지 않는다.
it("G70 extra review discards pending empty return focus on a new history entry", async () => {
  await app.navigate("/app/bookkeeping?tab=expenses&keep=empty#origin"); await app.choose('[aria-label="Bookkeeping scenario"]', "empty");
  await app.waitFor(() => expect(document.querySelector('[data-bank-entry="empty"]')).not.toBeNull()); await app.click('[data-bank-entry="empty"]');
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false));
  await act(async () => dependencies[1].setScenario("normal")); await app.click(".ledger-bank-nav a");
  await app.navigate("/app/bookkeeping?tab=expenses&keep=new#new");
  await app.waitFor(() => expect(document.querySelector('[data-bank-entry="empty"]')).not.toBeNull()); await app.settle(40);
  expect(document.activeElement === app.element('[data-bank-entry="empty"]')).toBe(false);
  expect(router.state.location.search).toContain("keep=new"); expect(router.state.location.hash).toBe("#new"); expect(attempts).not.toHaveBeenCalled();
});
