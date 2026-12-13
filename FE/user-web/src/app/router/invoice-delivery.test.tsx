import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
const app = setupPreviewApp("/app/invoices?outside=keep#delivery");
// 기능 : 실제 발송으로 생긴 대시보드 사건은 개발 상태 문자열 대신 업무 표현과 같은 청구서 링크를 표시한다.
it("review-20261210: displays sent invoice activity without internal delivery status", async () => {
  const id = await create(); await click('Send Now'); await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull());
  await click('Review delivery'); await click('Confirm send'); await app.waitFor(() => expect(document.querySelector('.invoice-delivery-dialog')).toBeNull());
  await app.navigate('/app'); await app.waitFor(() => expect(document.querySelector(`.dashboard-activities [data-target-id="${id}"]`)).not.toBeNull());
  const row = app.element(`.dashboard-activities [data-target-id="${id}"]`); expect(row.textContent).toContain('sent invoice'); expect(row.textContent).not.toMatch(/mock|preview|studio-a/i);
  expect(row.querySelector('a')?.getAttribute('href')).toBe(`/app/invoices/${encodeURIComponent(id)}`);
});
// 기능 : 실제 키보드 활성화처럼 버튼에 초점을 둔 뒤 실행한다.
async function focusClick(text: string, within = "body") { await act(async () => { const node = [...document.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(value => value.textContent?.trim() === text); if (!node) throw new Error(`Missing ${text}`); node.focus(); node.click(); }); await app.settle(); }
// 기능 : 표시 이름으로 현재 화면의 사용자 버튼을 실행한다.
async function click(text: string, within = "body") { await act(async () => { const node = [...document.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(value => value.textContent?.trim() === text); if (!node) throw new Error(`Missing ${text}`); node.click(); }); await app.settle(); }
// 기능 : textarea의 네이티브 입력 계약으로 긴 메시지를 입력한다.
async function textarea(selector: string, value: string) { await act(async () => { const node = app.element<HTMLTextAreaElement>(selector); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true })); }); }
// 기능 : 실제 앱 경로에서 저장된 단일 청구서를 준비한다.
async function create() { await click("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2"); await click("Create Invoice"); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull()); await click("+ Add New Row"); await app.input('[aria-label="Item 1 name"]', "Work"); await app.input('[aria-label="Item 1 price"]', "50"); await click("Save Changes"); await app.waitFor(() => expect(app.element(".invoice-document").textContent).toContain("Invoice changes saved")); return app.element('.invoice-document').dataset.invoiceId!; }
// 기능 : 원본 오류·문서 미저장·예약 확인·취소·재편집을 같은 문서 ID로 검증한다.
it("G61 shows future-date error then schedules and cancels the saved invoice", async () => {
  const id = await create(); await app.click('[aria-label="Schedule to send automatically"]'); expect(document.body.textContent).toContain("Your invoice must be issued in the future to enable auto-sending."); await app.click('[aria-label="Dismiss delivery error"]');
  await app.input('[aria-label="Edit invoice issue date"]', "2090-02-08"); await app.input('[aria-label="Edit invoice due date"]', "2090-03-08"); await app.click('[aria-label="Schedule to send automatically"]'); expect(document.body.textContent).toContain("Save or cancel your invoice changes"); await app.click('[aria-label="Dismiss delivery error"]'); await click("Save Changes");
  await app.click('[aria-label="Schedule to send automatically"]'); await click("Schedule Invoice", ".invoice-delivery-dialog"); await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull()); await textarea('[aria-label="Invoice email message"]', "Line one\n한글 안내"); const recipient = app.element<HTMLSelectElement>('[aria-label="Invoice recipient"]').value; await app.choose('[aria-label="Invoice recipient"]', recipient); expect(app.element<HTMLTextAreaElement>('[aria-label="Invoice email message"]').value).toBe("Line one\n한글 안내");
  await act(async () => { app.element('[aria-label="Invoice email message"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); }); await click("Review delivery"); expect(document.querySelector('[aria-label="Invoice email message"]')).not.toBeNull(); await act(async () => { app.element('[aria-label="Invoice email message"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); }); await app.settle(); await click("Review delivery"); await click("Confirm schedule"); await app.waitFor(() => expect(document.querySelector('.invoice-delivery-dialog')).toBeNull()); await app.settle(300); expect(document.body.textContent).toContain("Scheduled");
  const record = app.element('[data-delivery-id]').dataset.deliveryId; await app.click('[aria-label="Manage scheduled invoice"]'); await click("Disable Auto-Sending"); await app.waitFor(() => expect(document.querySelector('.invoice-delivery-dialog')).toBeNull()); await app.settle(300); expect(document.body.textContent).toContain("Drafted"); expect(app.element('[data-delivery-id]').dataset.deliveryId).toBe(record); expect(document.body.textContent).toContain("Schedule cancelled");
  await textarea('[aria-label="Invoice notes"]', "After cancellation"); expect(document.body.textContent).not.toContain("Auto-sending disabled."); await click("Save Changes"); expect(document.body.textContent).toContain("Invoice changes saved"); await click("‹ Invoices"); expect(document.querySelector(`[data-invoice-id="${id}"]`)?.textContent).toContain("Drafted");
});
// 기능 : 발송 확인 취소·화면 이탈·중복 확정 후 목록/미리보기의 같은 ID와 Sent를 검증한다.
it("G61 keeps sending separate from payment and discards abandoned compose drafts", async () => {
  const id = await create(); await click("Send Now"); await app.settle(500); await textarea('[aria-label="Invoice email message"]', "Discard me"); await app.click('.invoice-delivery-dialog [aria-label="Close dialog"]'); await click("Send Now"); await app.settle(500); expect(app.element<HTMLTextAreaElement>('[aria-label="Invoice email message"]').value).toBe(""); await click("Review delivery");
  await act(async () => { const button = [...document.querySelectorAll<HTMLButtonElement>('.invoice-delivery-dialog button')].find(value => value.textContent === "Confirm send")!; button.click(); button.click(); }); await app.waitFor(() => expect(document.querySelector('.invoice-delivery-dialog')).toBeNull()); await app.settle(300); expect(document.querySelectorAll('[data-delivery-id]')).toHaveLength(1); expect(document.body.textContent).toContain("Sent"); expect(document.body.textContent).toContain("Invoice sent");
  await click("Preview"); await app.settle(300); expect(document.body.textContent).toContain("Sent"); await app.navigate(`/app/invoices/${encodeURIComponent(id)}?outside=keep#delivery`); await app.settle(500); expect(document.body.textContent).toContain("Sent"); expect(document.querySelectorAll('[data-delivery-id]')).toHaveLength(1); await click("‹ Invoices"); const row = document.querySelector(`[data-invoice-id="${id}"]`)!; expect(row.textContent).toContain("Sent"); expect(row.textContent).toContain("$0.00");
});
// 기능 : 오류 닫기는 실제 발송 진입점으로, 확인 단계의 Back은 보존된 입력으로 초점을 돌린다.
it("G61 restores the actual delivery trigger when dismissing an error", async () => {
  await create(); await textarea('[aria-label="Invoice notes"]', "Keep this unsaved note"); await focusClick("Send Now");
  await app.click('[aria-label="Dismiss delivery error"]'); expect(document.activeElement?.textContent).toBe("Send Now");
  expect(app.element<HTMLTextAreaElement>('[aria-label="Invoice notes"]').value).toBe("Keep this unsaved note");
  await app.click('[aria-label="Schedule to send automatically"]'); await app.click('[aria-label="Dismiss delivery error"]'); expect(document.activeElement?.getAttribute("aria-label")).toBe("Schedule to send automatically");
  expect(document.querySelectorAll('[data-delivery-id]')).toHaveLength(0);
});
// 기능 : 재검토를 위해 뒤로 돌아가도 발송하지 않으며 초점과 입력을 유지한다.
it("G61 focuses the delivery input when returning from confirmation", async () => {
  await create(); await focusClick("Send Now"); await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull());
  await textarea('[aria-label="Invoice email message"]', "Preserve this draft"); await focusClick("Review delivery"); await focusClick("Back", ".invoice-delivery-dialog");
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Invoice recipient"); expect(app.element<HTMLTextAreaElement>('[aria-label="Invoice email message"]').value).toBe("Preserve this draft");
  expect(document.querySelectorAll('[data-delivery-id]')).toHaveLength(0);
});
