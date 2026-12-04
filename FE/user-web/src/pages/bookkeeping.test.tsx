import { act } from "react";
import { expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
const app = setupPreviewApp("/app/bookkeeping?tab=categories&keep=1#ledger");
// 기능 : 해당 이름의 실제 버튼을 눌러 키보드 복귀 대상을 보존한다.
async function press(text: string) { await act(async () => { const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === text); if (!button) throw new Error(`Button missing: ${text}`); button.focus(); button.click(); }); }
// 기능 : 조회 가능한 멤버는 분류 목록으로 이동하되 분류 생성·비용 일괄 변경 권한을 얻지 않는다.
it("G63 lets a read-only member reach categories without enabling expense writes", async () => {
  await app.navigate("/components"); await app.choose(".preview-tools label:first-of-type select", "preview-b"); await app.navigate("/app/bookkeeping?tab=expenses"); await app.settle(700);
  await app.click('[aria-label="Expense options"]'); const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".ledger-menu button"));
  expect(buttons.find(row => row.textContent === "Manage Categories")!.disabled).toBe(false); expect(buttons.find(row => row.textContent === "Edit Multiple")!.disabled).toBe(true);
  await press("Manage Categories"); await app.waitFor(() => expect(document.querySelectorAll("[data-category-id]").length).toBeGreaterThan(0));
  expect(Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === "New Category")!.disabled).toBe(true);
});
// 기능 : 저장 실패와 IME·중복 제출·재진입에서 실제 ID가 한 번만 생기는지 검증한다.
it("G63 creates one category after retry, blocks IME and restores the actual opener", async () => {
  await app.waitFor(() => expect(document.querySelectorAll("[data-category-id]").length).toBeGreaterThan(0)); await app.choose('[aria-label="Bookkeeping scenario"]', "write-error"); await app.settle(500); await press("New Category");
  await app.input('[aria-label="Category name"]', "Design Resources"); await app.click('[aria-label="Color #f3322c"]');
  await act(async () => { const input = app.element('[aria-label="Category name"]'); input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); app.element("dialog form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); await app.settle(); expect(document.querySelector("dialog[open]")).not.toBeNull(); expect(document.querySelector("dialog [role=alert]")).toBeNull();
  await act(async () => app.element('[aria-label="Category name"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await app.settle(10); await press("Save Category"); await app.waitFor(() => expect(app.element("dialog [role=alert]").textContent).toContain("preserved"));
  await press("Retry Save Category"); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); expect(document.activeElement?.textContent).toBe("New Category"); const row = app.element('[data-category-id*="created-"]'); const id = row.dataset.categoryId;
  expect(document.querySelectorAll('[data-category-id*="created-"]')).toHaveLength(1); await app.navigate("/app/bookkeeping?tab=expenses"); await app.navigate("/app/bookkeeping?tab=categories"); await app.waitFor(() => expect(app.element('[data-category-id*="created-"]').dataset.categoryId).toBe(id));
});
// 기능 : 취소·이력 복귀에서 초안을 폐기하고 잘못된 URL을 실제로 복구한다.
it("G63 discards abandoned drafts on history changes and recovers invalid URL state", async () => {
  await app.settle(500); await press("New Category"); await app.input('[aria-label="Category name"]', "Abandoned"); await press("Save Category"); expect(app.element("dialog [role=alert]").textContent).toContain("color"); await app.click('[aria-label="Close dialog"]'); expect(document.activeElement?.textContent).toBe("New Category");
  await press("New Category"); expect(app.element<HTMLInputElement>('[aria-label="Category name"]').value).toBe(""); await app.input('[aria-label="Category name"]', "History draft"); await app.navigate("/app/bookkeeping?tab=income"); await act(async () => router.navigate(-1)); await app.settle(500); expect(document.querySelector("dialog[open]")).toBeNull(); expect(router.state.location.hash).toBe("#ledger"); expect(router.state.location.search).toContain("keep=1");
  await app.navigate("/app/bookkeeping?tab=bad&from=2024-02-30&keep=1#ledger"); await press("Reset bookkeeping URL"); await app.waitFor(() => expect(document.querySelector(".ledger-overview")).not.toBeNull()); expect(router.state.location.search).not.toContain("2024-02-30"); expect(router.state.location.search).toContain("keep=1"); expect(router.state.location.hash).toBe("#ledger");
});
// 기능 : 옵션 실패·재시도·날짜 검증과 빈 결과/권한 오류를 서로 다른 UI로 확인한다.
it("G63 preserves expense records across preference changes and separates missing results from errors", async () => {
  await app.settle(500); await app.choose('[aria-label="Bookkeeping scenario"]', "write-error"); await app.settle(500); await app.click(".ledger-personal input"); await app.waitFor(() => expect(app.element(".ledger-categories [role=alert]").textContent).toContain("preserved")); expect(app.element<HTMLInputElement>(".ledger-personal input").checked).toBe(true);
  await press("Retry setting"); await app.waitFor(() => expect(app.element<HTMLInputElement>(".ledger-personal input").checked).toBe(false)); await press("‹ All Expenses"); await app.waitFor(() => expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(1));
  await app.click(".ledger-filter-top>button"); await app.click(".ledger-filter-grid>label>button"); await app.input('[aria-label="Expense start date"]', "2024-02-30"); await act(async () => app.element('[aria-label="Expense start date"]').dispatchEvent(new FocusEvent("focusout", { bubbles: true }))); expect(app.element(".ledger-filter-panel [role=alert]").textContent).toContain("valid"); expect(router.state.location.search).not.toContain("2024-02-30");
  await app.input('[aria-label="Expense start date"]', "2024-01-01"); await app.choose('[aria-label="Expense filter Currency"]', "EUR"); await app.settle(500); expect(document.body.textContent).toContain("No expenses match the applied filters.");
  await app.choose('[aria-label="Bookkeeping scenario"]', "read-error"); await app.waitFor(() => expect(document.body.textContent).toContain("Unable to load bookkeeping")); await press("Retry bookkeeping"); await app.waitFor(() => expect(document.body.textContent).toContain("No expenses match the applied filters."));
  await app.choose('[aria-label="Bookkeeping scenario"]', "denied"); await app.waitFor(() => expect(document.body.textContent).toContain("unavailable in this access scenario")); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(0);
});

// 기능 : 다른 탭의 상세·빈 ID·동시 상세를 오류로 구분하고 복구 시 실제 URL에서 제거한다.
it("G63–G67 recovers mismatched or simultaneous detail routes without dropping external context", async () => {
  for (const query of ["tab=income&expense=studio-a%3Aledger-expense%3Alunch", "tab=expenses&income=studio-a%3Aledger-income%3Aupwork", "tab=income&income=", "tab=income&income=one&expense=two"]) {
    await act(async () => router.navigate({ pathname: "/app/bookkeeping", search: `?${query}&keep=route`, hash: "#ledger" }, { state: { origin: "kept" } })); await app.settle(); expect(document.body.textContent).toContain("Invalid bookkeeping URL"); expect(document.querySelector("dialog[open]")).toBeNull(); await press("Reset bookkeeping URL"); await app.settle(); const params = new URLSearchParams(router.state.location.search); expect(params.has("income")).toBe(false); expect(params.has("expense")).toBe(false); expect(params.get("keep")).toBe("route"); expect(router.state.location.hash).toBe("#ledger"); expect(router.state.location.state).toEqual({ origin: "kept" }); expect(document.body.textContent).not.toContain("Invalid bookkeeping URL");
  }
});
