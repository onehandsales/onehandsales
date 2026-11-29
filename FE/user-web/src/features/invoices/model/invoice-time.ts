import type { InvoiceItem, InvoiceTime } from "./invoice-types";
import { invoiceDay } from "./invoice-document";
// 기능 : 조회 기간의 실제 날짜와 양끝 포함 범위를 검증한다.
export function invoiceTimeRange(from: string, to: string) { if (invoiceDay(from) > invoiceDay(to)) throw new Error("Choose a valid time range with start on or before end."); }
// 기능 : 원시 초를 변경하지 않고 청구 수량 표시만 소수 셋째 자리로 반올림한다.
export function invoiceTimeQuantity(entries: InvoiceTime[]) { return (entries.reduce((sum, entry) => sum + entry.seconds, 0) / 3600).toFixed(3); }
// 기능 : 시간 항목은 저장된 원본 minor 금액을 합산하고 표시용 수량으로 역산하지 않는다.
export function invoiceTimeAmount(entries: InvoiceTime[]) { return entries.reduce((sum, entry) => sum + entry.amountMinor, 0); }
// 기능 : 시간 snapshot 필드와 고정 수량·요율을 검증하여 원본과 임의로 어긋나는 항목을 거부한다.
export function validateTimeItem(item: InvoiceItem, workspaceId: string) {
  if (!item.time) return; if (!item.time.length || item.unit !== "hour" || item.service) throw new Error("Invalid timesheet item.");
  const rate = item.time[0]!.rateMinor;
  for (const entry of item.time) { invoiceDay(entry.day); if (entry.workspaceId !== workspaceId || !entry.id.startsWith(`${workspaceId}:`) || entry.rateMinor !== rate || ![entry.seconds, entry.rateMinor, entry.amountMinor].every(Number.isSafeInteger) || entry.seconds <= 0 || entry.rateMinor < 0 || entry.amountMinor < 0) throw new Error("Invalid time snapshot."); }
  if (item.quantity !== invoiceTimeQuantity(item.time) || item.price !== (rate / 100).toFixed(2)) throw new Error("Change time selection through Edit Timesheet.");
}
