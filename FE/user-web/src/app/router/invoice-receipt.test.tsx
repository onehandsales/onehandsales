import { router } from "@/app/router/router";
import { act } from "react";
import { expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
const injected = vi.hoisted(() => ({ invoices: null as import("@/features/invoices/model/invoice-types").InvoiceStore | null }));
vi.mock("@/features/invoices", async original => { const actual = await original<typeof import("@/features/invoices")>(); return { ...actual,
  // 기능 : 실제 저장소에 실패 시나리오만 주입하여 화면의 재시도 결과를 확인한다.
  createInvoiceStore(...args: Parameters<typeof actual.createInvoiceStore>) { injected.invoices = actual.createInvoiceStore(...args); return injected.invoices; },
}; });
const app = setupPreviewApp("/app/invoices?outside=keep#payment");
// 기능 : 표시 이름으로 실제 사용자 버튼을 실행한다.
async function click(text: string, within = "body") { await act(async () => { const node = [...document.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(value => value.textContent?.trim() === text); if (!node) throw new Error(`Missing ${text}`); node.click(); }); await app.settle(); }
// 기능 : textarea에 네이티브 값 변경과 입력 이벤트를 전달한다.
async function textarea(selector: string, value: string) { await act(async () => { const node = app.element<HTMLTextAreaElement>(selector); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true })); }); }
// 기능 : 독립 문서와 70.04 USD 저장본을 준비한다.
async function create(kind = "single") { await click("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2"); await app.choose('[aria-label="Invoice Type"]', kind); await click("Create Invoice"); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull()); await click("+ Add New Row"); await app.input('[aria-label="Item 1 name"]', "Work"); await app.input('[aria-label="Item 1 price"]', "70.04"); await click("Save Changes"); return app.element('.invoice-document').dataset.invoiceId!; }
// 기능 : 저장 후 현재 청구서 조회가 준비된 상태에서만 입금 제어를 실행한다.
async function open() {
  const trigger = '[aria-label="Invoice actions"]';
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(trigger).disabled).toBe(false));
  await app.click(trigger);
  await app.waitFor(() => expect(app.element<HTMLButtonElement>('.invoice-action-menu [role="menuitem"]').disabled).toBe(false));
  await click("Record Payment");
}
// 기능 : 실패 후 같은 금액 재시도·부분납/완납·같은 ID 재조회·미리보기 잔액을 검증한다.
it("G62 retries one partial payment then records an independent remaining payment", async () => {
  const id = await create(); await act(async () => injected.invoices!.setScenario("write-error")); await app.settle(400); await open(); await app.click('input[name="payment-size"]:not(:checked)'); await app.input('[aria-label="Payment amount"]', "0"); await click("Review payment"); expect(document.querySelector('.invoice-receipt-dialog')?.textContent).toContain("greater than zero");
  await app.input('[aria-label="Payment amount"]', "20.00"); await textarea('[aria-label="Payment note"]', "Manual\n한글"); await act(async () => app.element('[aria-label="Payment note"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await click("Review payment"); expect(document.querySelector('[aria-label="Payment amount"]')).not.toBeNull(); await act(async () => app.element('[aria-label="Payment note"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await app.settle(); await click("Review payment"); await click("Confirm payment"); expect(document.querySelector('.invoice-receipt-dialog')?.textContent).toContain("preserved"); expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(0);
  await click("Back", ".invoice-receipt-dialog"); expect(document.activeElement?.getAttribute("aria-label")).toBe("Payment amount"); expect(document.querySelector('.invoice-receipt-dialog')?.textContent).not.toContain("Your inputs are preserved"); expect(app.element<HTMLInputElement>('[aria-label="Payment amount"]').value).toBe("20.00"); expect(app.element<HTMLTextAreaElement>('[aria-label="Payment note"]').value).toBe("Manual\n한글"); await click("Review payment");
  await act(async () => { const button = [...document.querySelectorAll<HTMLButtonElement>('.invoice-receipt-dialog button')].find(value => value.textContent === "Confirm payment")!; button.click(); button.click(); }); await app.waitFor(() => expect(document.querySelector('.invoice-receipt-dialog')).toBeNull()); await app.settle(300); expect(document.body.textContent).toContain("Balance: $50.04"); const first = app.element('[data-payment-record-id]').dataset.paymentRecordId;
  await open(); expect(app.element<HTMLInputElement>('[aria-label="Payment amount"]').value).toBe("50.04"); await click("Review payment"); await click("Confirm payment"); await app.waitFor(() => expect(document.querySelector('.invoice-receipt-dialog')).toBeNull()); await app.settle(300); expect(document.body.textContent).toContain("Paid"); expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(2); expect(app.element('[data-payment-record-id]').dataset.paymentRecordId).toBe(first);
  await click("Preview"); expect(document.body.textContent).toContain("Paid"); expect(document.body.textContent).toContain("$0.00"); await app.navigate(`/app/invoices/${encodeURIComponent(id)}?outside=keep#payment`); await app.settle(400); expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(2); await click("‹ Invoices"); expect(document.querySelector(`[data-invoice-id="${id}"]`)?.textContent).toContain("Paid");
});
// 기능 : 구독 카드 차단을 재현하며 결제 설정 후속 진입은 단일 모달과 미저장 문서를 보존한다.
it("G62 keeps the captured subscription block and opens only local payment settings", async () => {
  const id = await create("subscription"); await open(); await app.settle(400); expect(document.querySelector('.invoice-payment-block')?.textContent).toContain("Please enable credit card payments for this invoice."); expect(document.querySelector('[aria-label="Payment amount"]')).toBeNull(); await click("Payment Methods", ".invoice-receipt-dialog"); expect(document.querySelectorAll('dialog')).toHaveLength(1); expect(document.querySelector('.invoice-receipt-dialog')).toBeNull(); await app.click('dialog [aria-label="Close dialog"]'); expect(app.element('.invoice-document').dataset.invoiceId).toBe(id); expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(0);
  await textarea('[aria-label="Invoice notes"]', "Unsaved note"); await open(); expect(document.querySelector('.invoice-receipt-dialog')?.textContent).toContain("Save or cancel your invoice changes"); await app.click('.invoice-receipt-dialog [aria-label="Close dialog"]'); expect(app.element<HTMLTextAreaElement>('[aria-label="Invoice notes"]').value).toBe("Unsaved note");
});
// 기능 : 입력 취소·이력 이동은 영수증을 만들지 않고 재진입 시 새로운 잔액 초안을 만든다.
it("G62 discards cancelled payment inputs and restores menu focus", async () => {
  const id = await create(); await open(); await app.click('input[name="payment-size"]:not(:checked)'); await app.input('[aria-label="Payment amount"]', "12.34"); await click("Cancel", ".invoice-receipt-dialog"); expect(document.activeElement?.getAttribute("aria-label")).toBe("Invoice actions"); await open(); expect(app.element<HTMLInputElement>('[aria-label="Payment amount"]').value).toBe("70.04"); await act(async () => router.navigate(-1)); await app.settle(300); expect(router.state.location.pathname).toBe('/app/invoices'); await act(async () => router.navigate(1)); await app.settle(300); expect(app.element('.invoice-document').dataset.invoiceId).toBe(id); expect(router.state.location.search).toContain('outside=keep'); expect(router.state.location.hash).toBe('#payment'); expect(document.querySelector('.invoice-receipt-dialog')).toBeNull(); expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(0);
});
// 기능 : 입금 확인에서 Back으로 돌아올 때 입력·잔액을 보존하고 키보드 초점을 폼으로 복원한다.
it("G62 focuses the payment input when returning from confirmation", async () => {
  await create(); await open(); await app.click('input[name="payment-size"]:not(:checked)'); await app.input('[aria-label="Payment amount"]', "12.34"); await click("Review payment");
  await act(async () => { const button = [...document.querySelectorAll<HTMLButtonElement>('.invoice-receipt-dialog button')].find(value => value.textContent === "Back")!; button.focus(); button.click(); });
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Payment amount"); expect(app.element<HTMLInputElement>('[aria-label="Payment amount"]').value).toBe("12.34"); expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(0);
});

// 기능 : 구독 입금 차단에서 결제 설정을 닫으면 사라진 후속 버튼 대신 원래 메뉴 진입점으로 복귀한다.
it('G62 returns from subscription payment settings to the original invoice actions', async () => {
  await create('subscription'); await open(); await app.waitFor(() => expect(document.querySelector('.invoice-receipt-followup')).not.toBeNull());
  await act(async () => { app.element<HTMLButtonElement>('.invoice-receipt-followup').focus(); app.element<HTMLButtonElement>('.invoice-receipt-followup').click(); });
  expect(document.querySelectorAll('dialog')).toHaveLength(1); await app.click('.payment-methods-dialog [aria-label="Close dialog"]'); expect(document.activeElement?.getAttribute('aria-label')).toBe('Invoice actions'); expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(0);
  await open(); await app.waitFor(() => expect(document.querySelector('.invoice-receipt-followup')).not.toBeNull()); await click('Payment Methods', '.invoice-receipt-dialog'); const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await app.click('.payment-methods-dialog [aria-label="Close dialog"]'); expect(document.activeElement === outside).toBe(true);
});
