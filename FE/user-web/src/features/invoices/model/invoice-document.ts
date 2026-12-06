import { copyDelivery } from "./invoice-delivery";
import { copyContent } from "./invoice-content";
import type { InvoiceCreateDraft, InvoiceDetails, InvoiceDocument } from "./invoice-types";
// 기능 : 날짜 문자열을 UTC 자정으로 검증하여 잘못된 달력 입력과 rollover를 거부한다.
export function invoiceDay(value: string): number {
  if (!/^(19\d{2}|[2-9]\d{3})-\d{2}-\d{2}$/.test(value) || value.startsWith("9999")) throw new Error("Enter a valid date from 1900 to 9998 (YYYY-MM-DD).");
  const time = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) throw new Error("Enter a valid calendar date.");
  return time;
}
// 기능 : 시계와 복사된 지급 일수로 초기 날짜를 계산하되 반복 회차는 생성하지 않는다.
export function invoiceDue(day: string, days: number) { const result = new Date(invoiceDay(day) + days * 86400000).toISOString().slice(0, 10); invoiceDay(result); return result; }
// 기능 : 발행일·만기와 문서별 노트·세금 번호만 검증한다.
export function validateInvoiceDetails(input: InvoiceDetails): InvoiceDetails {
  if (invoiceDay(input.due) < invoiceDay(input.issued)) throw new Error("Due date must be on or after the issue date.");
  if (input.note.length > 5000 || input.taxId.length > 100) throw new Error("Use up to 5000 note characters and 100 Tax ID characters.");
  return { issued: input.issued, due: input.due, note: input.note.trim(), taxId: input.taxId.trim(), content: input.content };
}
// 기능 : 생성 유형과 반복 종료 조건을 검증하고 Single의 숨은 반복값은 저장하지 않는다.
export function invoiceRecurrence(input: InvoiceCreateDraft): InvoiceDocument["repeat"] {
  validateInvoiceDetails({ ...input, note: "", taxId: "" });
  if (!["single", "recurring", "subscription"].includes(input.kind)) throw new Error("Choose an invoice type.");
  if (input.kind === "single") return null;
  if (!/^\d{1,2}$/.test(input.interval) || Number(input.interval) < 1 || !["weeks", "months"].includes(input.unit) || !["manual", "date"].includes(input.end)) throw new Error("Choose a repeat interval of 1–99 weeks or months.");
  if (input.end === "date" && invoiceDay(input.until) < invoiceDay(input.issued)) throw new Error("Repeat until must be on or after the issue date.");
  return { interval: Number(input.interval), unit: input.unit, until: input.end === "date" ? input.until : null };
}
// 기능 : 기존 생성 검증을 필드 설명으로 연결하며 날짜·반복 저장 정책은 유지한다.
export function invoiceCreateErrors(input: InvoiceCreateDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const key of ['issued', 'due', ...(input.kind !== 'single' && input.end === 'date' ? ['until'] : [])] as const) {
    try { invoiceDay(input[key as 'issued' | 'due' | 'until']); } catch (reason) { errors[key] = (reason as Error).message; }
  }
  if (!errors.issued && !errors.due && input.due < input.issued) errors.due = 'Due date must be on or after the issue date.';
  if (input.kind !== 'single' && input.end === 'date' && !errors.issued && !errors.until && input.until < input.issued) errors.until = 'Repeat until must be on or after the issue date.';
  if (!Object.keys(errors).length) { try { invoiceRecurrence(input); } catch (reason) { errors.kind = (reason as Error).message; } }
  return errors;
}
// 기능 : 문서 조회 복사에서도 File 객체를 유지하며 변경 가능한 값을 독립 복사한다.
export function copyInvoice(row: InvoiceDocument): InvoiceDocument { return { ...row, deliveries: row.deliveries.map(copyDelivery), receipts: row.receipts.map(receipt => ({ ...receipt })), content: copyContent(row.content), defaults: { ...row.defaults }, repeat: row.repeat ? { ...row.repeat } : null, branding: row.branding ? { ...row.branding, defaults: { ...row.branding.defaults } } : null }; }
