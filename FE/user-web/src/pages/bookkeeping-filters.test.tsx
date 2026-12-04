import { act } from "react";
import { expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
const app = setupPreviewApp("/app/bookkeeping?tab=expenses&keep=1#ledger");
// 기능 : 입력 확정은 실제 blur 경로를 사용한다.
async function blur(selector: string) { await act(async () => app.element(selector).dispatchEvent(new FocusEvent("focusout", { bubbles: true }))); }
// 기능 : 키보드 경로의 정렬은 오류가 있거나 아직 확정하지 않은 필터 초안을 적용하지 않는다.
it("G66 sorts applied results independently of an invalid filter draft", async () => {
  await app.settle(700); await app.click(".ledger-filter-top>button");
  await app.input('[aria-label="Expense filter Max Amount"]', "unfinished"); await blur('[aria-label="Expense filter Max Amount"]');
  expect(document.querySelector(".ledger-filter-panel [role=alert]")).not.toBeNull();
  await act(async () => { const button = Array.from(document.querySelectorAll<HTMLButtonElement>(".ledger-table th button")).find(row => row.textContent === "Name ↕")!; button.focus(); button.click(); });
  await app.settle(); expect(new URLSearchParams(router.state.location.search).get("esort")).toBe("name");
  expect(router.state.location.search).not.toContain("emax="); expect(router.state.location.search).toContain("keep=1"); expect(router.state.location.hash).toBe("#ledger");
  expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(3); expect(document.querySelector(".ledger-filter-panel")).toBeNull();
  expect(document.activeElement?.textContent).toBe("Name ↕");
  await app.click(".ledger-filter-top>button"); expect(app.element<HTMLInputElement>('[aria-label="Expense filter Max Amount"]').value).toBe("");
});
// 기능 : 칩·무결과·패널 유지·같은 ID 보존·이력 복귀와 잘못된 URL 복구를 검증한다.
it("G66 restores filtered IDs and discards draft/panel/selection on history changes", async () => {
  await app.settle(700); await app.click('[aria-label="Select expense Lunch"]'); await app.click(".ledger-filter-top>button"); await app.choose('[aria-label="Expense filter Status"]', "Non-billable"); await app.settle(); expect(document.querySelector(".ledger-bulk-bar")).toBeNull(); expect(document.querySelector(".ledger-filter-panel")).not.toBeNull(); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(2);
  const category = Array.from(app.element<HTMLSelectElement>('[aria-label="Expense filter Category"]').options).find(row => row.text === "Advertising")!.value; await app.choose('[aria-label="Expense filter Category"]', category); expect(document.body.textContent).toContain("No expenses match"); await app.choose('[aria-label="Expense filter Has Receipt"]', "yes"); await app.click('[aria-label="Remove Category Advertising"]'); await app.click('[aria-label="Remove Has receipt"]'); await app.settle(); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(2);
  await app.click(".ledger-filter-top>button"); await app.input('[aria-label="Expense filter Min Amount"]', "unfinished"); await act(async () => router.navigate(-1)); await app.settle(); expect(document.querySelector(".ledger-filter-panel")).toBeNull(); await act(async () => router.navigate(1)); await app.settle(); expect(document.querySelector(".ledger-filter-panel")).toBeNull(); expect(router.state.location.search).toContain("keep=1"); expect(router.state.location.hash).toBe("#ledger");
  await app.navigate("/app/bookkeeping?tab=expenses&emin=-1&keep=1#ledger"); await app.click("[role=alert] button"); await app.settle(500); expect(router.state.location.search).not.toContain("emin="); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(3);
});
// 기능 : IME·금액 오류·고객 재선택·빠른 조건 변경·조회 실패를 빈 결과와 구분한다.
it("G66 guards composition and relationship changes without consuming stale queries", async () => {
  await app.settle(700); await app.click(".ledger-filter-top>button"); const projectSelect = app.element<HTMLSelectElement>('[aria-label="Expense filter Project"]'), projectId = projectSelect.options[1]!.value; await app.choose('[aria-label="Expense filter Project"]', projectId); await app.choose('[aria-label="Expense filter Project"]', projectId); expect(app.element<HTMLSelectElement>('[aria-label="Expense filter Project"]').value).toBe(projectId);
  await app.input('[aria-label="Expense filter Min Amount"]', "0"); await blur('[aria-label="Expense filter Min Amount"]'); expect(app.element(".ledger-filter-panel [role=alert]").textContent).toContain("currency"); await app.choose('[aria-label="Expense filter Currency"]', "USD"); expect(router.state.location.search).toContain("emin=0");
  await app.input('[aria-label="Find an expense"]', "조합"); await act(async () => app.element('[aria-label="Find an expense"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await blur('[aria-label="Find an expense"]'); expect(router.state.location.search).not.toContain("eq="); await act(async () => app.element('[aria-label="Find an expense"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await app.settle(20); await blur('[aria-label="Find an expense"]'); expect(new URLSearchParams(router.state.location.search).get("eq")).toBe("조합");
  await app.choose('[aria-label="Bookkeeping scenario"]', "slow"); await app.navigate("/app/bookkeeping?tab=expenses&eq=Prints"); await app.navigate("/app/bookkeeping?tab=expenses&eq=Lunch"); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(0); await app.settle(2000); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(1); expect(app.element("[data-expense-id]").textContent).toContain("Lunch");
  await app.choose('[aria-label="Bookkeeping scenario"]', "denied"); await app.settle(500); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(0); expect(document.body.textContent).toContain("unavailable");
});
