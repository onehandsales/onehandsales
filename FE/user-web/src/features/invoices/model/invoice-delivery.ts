import { copyContent, invoiceTotals, validateInvoiceContent } from "./invoice-content";
import { invoiceDay, validateInvoiceDetails } from "./invoice-document";
import type { InvoiceDocument, InvoiceContent } from "./invoice-types";

export type InvoiceDeliveryInput = { mode: "send" | "schedule"; contactIds: string[]; subject: string; message: string; attachmentIds: string[] };
export type InvoiceDelivery = InvoiceDeliveryInput & { id: string; invoiceId: string; workspaceId: string; clientId: string; projectId: string; actorId: string; createdAt: number; scheduledAt: number | null; cancelledAt: number | null; recipients: { id: string; name: string; email: string }[]; snapshot: { revision: number; issued: string; due: string; totalMinor: number; note: string; content: InvoiceContent } };
export const FUTURE_INVOICE_ERROR = "Your invoice must be issued in the future to enable auto-sending.";
// 기능 : 주입 시계의 UTC 오늘과 발행일 자정을 비교하며 반복 종료일을 사용하지 않는다.
export function invoiceScheduleTime(issued: string, now: number) { const day = invoiceDay(issued); if (day <= invoiceDay(new Date(now).toISOString().slice(0, 10))) throw new Error(FUTURE_INVOICE_ERROR); return day; }
// 기능 : 발송 대상 저장본·양수 금액과 수신 입력을 검증하고 원시 문서를 변경하지 않는다.
export function validateDelivery(row: InvoiceDocument, input: InvoiceDeliveryInput, now: number) {
  validateInvoiceDetails(row); const content = validateInvoiceContent(row.content, row.id, row.workspaceId);
  if (!content.items.length || invoiceTotals(content).total <= 0) throw new Error("Save at least one item with a positive invoice total before sending.");
  if (row.status === "Scheduled") throw new Error("Disable auto-sending before changing this delivery.");
  if (row.paidMinor > 0) throw new Error("This local preview does not send invoices with recorded payments.");
  if (!["send", "schedule"].includes(input.mode) || !input.contactIds.length || new Set(input.contactIds).size !== input.contactIds.length) throw new Error("Choose valid invoice recipients.");
  if (!input.subject.trim() || input.subject.length > 200 || input.message.length > 5000) throw new Error("Enter a subject (up to 200 characters) and message up to 5000 characters.");
  if (input.attachmentIds.some(id => !content.attachments.some(file => file.id === id)) || new Set(input.attachmentIds).size !== input.attachmentIds.length) throw new Error("Choose attachments from the saved invoice.");
  return input.mode === "schedule" ? invoiceScheduleTime(row.issued, now) : null;
}
// 기능 : 발송 snapshot과 수신 입력을 독립 복사하고 로컬 File 참조만 보존한다.
export function copyDelivery(row: InvoiceDelivery): InvoiceDelivery { return { ...row, contactIds: [...row.contactIds], attachmentIds: [...row.attachmentIds], recipients: row.recipients.map(contact => ({ ...contact })), snapshot: { ...row.snapshot, content: copyContent(row.snapshot.content) } }; }
