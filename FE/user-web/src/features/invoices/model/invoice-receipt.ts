import { invoiceDay } from "./invoice-document";
import type { InvoiceDocument } from "./invoice-types";
export type InvoiceReceiptInput = { amount: string; method: "bank" | "cash" | "check" | "other"; day: string; note: string; notify: boolean; message: string };
export type InvoiceReceipt = Omit<InvoiceReceiptInput, "amount"> & { id: string; invoiceId: string; workspaceId: string; clientId: string; projectId: string; actorId: string; amountMinor: number; currency: "USD"; recordedAt: number };
// 기능 : 입금 문자열을 정수 cent로 검증하고 잔액 초과·0·부정확한 소수를 거부한다.
export function validateReceipt(row: InvoiceDocument, input: InvoiceReceiptInput, now: number) {
  if (row.status === "Scheduled") throw new Error("Disable auto-sending before recording a payment.");
  if (row.paidMinor >= row.totalMinor) throw new Error("There is no outstanding balance on this invoice.");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(input.amount)) throw new Error("Enter a positive USD amount with at most two decimal places.");
  const [whole, fraction = ""] = input.amount.split("."); const amountMinor = Number(BigInt(whole!) * 100n + BigInt(fraction.padEnd(2, "0")));
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > row.totalMinor - row.paidMinor) throw new Error("Payment must be greater than zero and no more than the outstanding balance.");
  if (invoiceDay(input.day) > invoiceDay(new Date(now).toISOString().slice(0, 10))) throw new Error("Date paid cannot be in the future in this local preview.");
  if (!["bank", "cash", "check", "other"].includes(input.method) || typeof input.notify !== "boolean") throw new Error("Choose a supported payment method and notification option.");
  if (input.note.length > 5000 || input.message.length > 5000) throw new Error("Use up to 5000 characters for notes and messages.");
  return amountMinor;
}
