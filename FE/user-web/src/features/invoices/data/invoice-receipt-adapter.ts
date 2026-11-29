import type { PreviewScope } from "@/features/preview";
import type { InvoiceDocument } from "../model/invoice-types";
import type { InvoicePaymentStore } from "../model/payment-types";
import { copyInvoice } from "../model/invoice-document";
import { validateReceipt, type InvoiceReceiptInput } from "../model/invoice-receipt";
type Access = { current(scope: PreviewScope, id: string): InvoiceDocument; wait(scope: PreviewScope, signal: AbortSignal, write?: boolean): Promise<void>; fail(): void; publish(): void; now(): number; generation(): number; payments?: InvoicePaymentStore };
// 기능 : 입금 의도·영수증과 Paid/잔액을 원자 갱신하며 실제 결제나 원장 기록을 만들지 않는다.
export function invoiceReceiptAdapter(access: Access) {
  const attempts = new Map<string, { id: string; revision: number; input: InvoiceReceiptInput; result?: InvoiceDocument }>();
  // 기능 : 최초 제출 입력을 고정하고 실패·중복·낡은 revision을 처리한 뒤 한 번만 누적한다.
  async function recordPayment(scope: PreviewScope, id: string, revision: number, input: InvoiceReceiptInput, intent: string, signal: AbortSignal) {
    access.current(scope, id); const generation = access.generation(); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`;
    let attempt = attempts.get(key); if (!attempt) { attempt = { id, revision, input: { ...input } }; attempts.set(key, attempt); }
    const captured = attempt; await access.wait(scope, signal, true); if (captured.result) return copyInvoice(captured.result);
    const row = access.current(scope, captured.id);
    if (row.kind === "subscription") {
      const connection = await access.payments?.read(scope, signal); await access.wait(scope, signal, true);
      if (generation !== access.generation()) throw new DOMException("Payment context changed", "AbortError");
      if (!connection?.cardPayments) throw new Error("Please enable credit card payments for this invoice.");
      throw new Error("Manual recording for subscriptions is not supported in this local preview. No payment was recorded.");
    }
    if (row.revision !== captured.revision) throw new Error("Invoice changed. Close and reopen Record Payment to review the balance.");
    const amountMinor = validateReceipt(row, captured.input, access.now()); access.fail();
    row.receipts.push({ method: captured.input.method, day: captured.input.day, notify: captured.input.notify, note: captured.input.note.trim(), message: captured.input.notify ? captured.input.message.trim() : "", id: `${row.id}:receipt:${crypto.randomUUID()}`, invoiceId: row.id, workspaceId: scope.workspaceId, clientId: row.clientId, projectId: row.projectId, actorId: scope.actorId, currency: row.currency, amountMinor, recordedAt: access.now() });
    row.paidMinor += amountMinor; if (row.paidMinor === row.totalMinor) row.status = "Paid"; row.revision++; captured.result = copyInvoice(row); access.publish(); return copyInvoice(row);
  }
  // 기능 : 앱 Reset에서 입금 시도 영수증을 함께 폐기한다.
  function reset() { attempts.clear(); }
  return { recordPayment, reset };
}
