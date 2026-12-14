import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const app = setupPreviewApp("/app/bookkeeping?tab=expenses&keep=1#ledger");
// 기능 : 실제 진입점을 초점 대상으로 두고 버튼 의도를 전달한다.
async function press(text: string) { await act(async () => { const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(value => value.textContent === text); if (!button) throw new Error(`Missing button ${text}`); button.focus(); button.click(); }); }
// 기능 : 비용 저장 안내는 Overview 기본 기간이 아닌 현재 Expenses의 확정 기간·통화를 사용한다.
it("G64 reports an outside-period expense only when the list actually restricts its date or currency", async () => {
  await app.settle(500);
  for (const filtered of [false, true]) {
    if (filtered) { await app.navigate("/app/bookkeeping?tab=expenses&from=2024-01-01&to=2024-02-06&currency=USD"); await app.settle(500); }
    await press("New Expense"); await app.settle(500); await app.input('[aria-label="Expense name"]', filtered ? "Filtered expense" : "Visible expense");
    await app.input('[aria-label="Expense amount"]', "12"); await app.input('[aria-label="Expense date"]', "2026-11-29"); await app.choose('[aria-label="Expense currency"]', "EUR");
    await press("Create Expense");
    await app.waitFor(() => {
      expect(document.querySelector("dialog[open]")).toBeNull();
      expect(app.element(".ledger-notice").textContent?.includes("Outside the current period or currency.")).toBe(filtered);
      expect(document.querySelectorAll('[data-expense-id*="created-"]')).toHaveLength(filtered ? 0 : 1);
    });
    await press("View expense"); await app.waitFor(() => expect(app.element("dialog").textContent).toContain(filtered ? "Filtered expense" : "Visible expense"));
    expect(app.element("[data-saved-expense-id]").textContent).toContain("€12.00"); await press("Back to expenses");
  }
});
// 기능 : placeholder 반복 오류·IME·실패 재시도·저장 ID 재진입과 조회 문맥 보존을 검증한다.
it("G64 creates one expense after validation and retry, preserving IDs and navigation", async () => {
  await app.settle(500); await app.choose('[aria-label="Bookkeeping scenario"]', "write-error"); await app.settle(500); await press("New Expense"); await app.settle(500);
  expect(app.element<HTMLInputElement>('[aria-label="Expense amount"]').value).toBe(""); await app.input('[aria-label="Expense name"]', "New travel"); await app.input('[aria-label="Expense amount"]', "125"); await app.input('[aria-label="Expense date"]', "2024-02-06"); await app.choose('[aria-label="Expense category"]', "studio-a:ledger-category:advertising"); await app.choose('[aria-label="Expense project"]', "studio-a:team-project-2");
  await act(async () => { const input = app.element('[aria-label="Expense name"]'); input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); app.element("dialog form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); expect(document.querySelector("dialog [role=alert]")).toBeNull(); await act(async () => app.element('[aria-label="Expense name"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
  await act(async () => { const label = Array.from(document.querySelectorAll("dialog label")).find(row => row.textContent === "Recurring Expense")!; (label.querySelector("input") as HTMLInputElement).click(); }); await press("Create Expense"); expect(app.element("dialog [role=alert]").textContent).toContain("greater than 0");
  await app.input('[aria-label="Repeat interval"]', "30"); await app.choose('[aria-label="Repeat unit"]', "days"); await press("Add Note"); await act(async () => { const area = app.element<HTMLTextAreaElement>('[aria-label="Expense notes"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(area, "Travel notes"); area.dispatchEvent(new Event("input", { bubbles: true })); });
  await app.choose('[aria-label="Expense project"]', "studio-a:team-project-2"); expect(app.element<HTMLInputElement>('[aria-label="Repeat interval"]').value).toBe("30"); await press("Create Expense"); await app.waitFor(() => expect(app.element("dialog [role=alert]").textContent).toContain("preserved")); await press("Retry Create Expense");
  await app.waitFor(() => {
    expect(document.querySelector("dialog[open]")).toBeNull();
    expect(document.activeElement?.textContent).toBe("New Expense");
  }); expect(document.body.textContent).toContain("You created a new"); await press("View expense"); await app.waitFor(() => expect(document.querySelector("[data-saved-expense-id]")).not.toBeNull()); const id = app.element("[data-saved-expense-id]").dataset.savedExpenseId!;
  expect(app.element("dialog").textContent).toContain("30 days"); expect(app.element("dialog").textContent).toContain("Travel notes"); expect(router.state.location.search).toContain("keep=1"); expect(router.state.location.hash).toBe("#ledger"); await press("Back to expenses"); await app.waitFor(() => expect(document.querySelectorAll('[data-expense-id*="created-"]')).toHaveLength(1)); expect(document.activeElement?.textContent).toBe("New travel");
  await press("New travel"); expect(app.element("[data-saved-expense-id]").dataset.savedExpenseId).toBe(id); await press("Back to expenses"); await app.navigate(`/app/bookkeeping?tab=expenses&expense=${encodeURIComponent(id)}`); await app.waitFor(() => expect(app.element("[data-saved-expense-id]").dataset.savedExpenseId).toBe(id));
});
// 기능 : 잘못된 파일·초안 취소·이력 이탈이 기존 저장 비용을 손상하지 않는지 확인한다.
it("G64 discards invalid image and note drafts on cancel and history changes", async () => {
  await app.settle(500); await press("New Expense"); await app.settle(500); await press("Add Note"); await app.input('[aria-label="Expense name"]', "Discarded");
  await act(async () => { const input = app.element<HTMLInputElement>('[aria-label="Expense image"]'); Object.defineProperty(input, "files", { configurable: true, value: [new File(["bad"], "file.txt", { type: "text/plain" })] }); input.dispatchEvent(new Event("change", { bubbles: true })); }); expect(app.element("dialog [role=alert]").textContent).toContain("PNG"); await app.click('[aria-label="Close dialog"]'); expect(document.activeElement?.textContent).toBe("New Expense"); await press("New Expense"); expect(document.querySelector("dialog [role=alert]")).toBeNull(); expect(document.querySelector('[aria-label="Expense notes"]')).toBeNull(); expect(app.element<HTMLInputElement>('[aria-label="Expense name"]').value).toBe("");
  await app.navigate("/app/bookkeeping?tab=income"); await act(async () => router.navigate(-1)); await app.settle(500); expect(document.querySelector("dialog[open]")).toBeNull(); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(3);
});

// 기능 : 개인용 비용을 업무용으로 바꿔도 수정 취소의 초점과 저장한 거래 ID를 보존한다.
it("TG26 restores edit focus and clears the personal-only category for a business expense", async () => {
  await app.waitFor(() => expect(document.querySelector('[data-expense-open$=":lunch"]')).not.toBeNull());
  await app.click('[data-expense-open$=":lunch"]');
  await press("Edit Expense");
  await press("Business");
  expect(app.element<HTMLSelectElement>('[aria-label="Expense category"]').value).toBe("");
  await press("Cancel");
  expect(document.activeElement?.textContent).toBe("Edit Expense");
  await press("Edit Expense");
  await press("Business");
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-expense-dialog button[type=submit]").disabled).toBe(false));
  await press("Save Expense");
  await app.waitFor(() => {
    const saved = app.element('[data-saved-expense-id$=":lunch"]');
    expect(saved.textContent).toContain("Uncategorized");
    expect(saved.textContent).toContain("Business");
    expect(document.querySelectorAll('[data-expense-id$=":lunch"]')).toHaveLength(1);
  });
});
