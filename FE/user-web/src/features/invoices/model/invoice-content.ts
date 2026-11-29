import { invoiceTimeAmount, validateTimeItem } from "./invoice-time";
import type { InvoiceContent, InvoiceFile, InvoiceItem } from "./invoice-types";
// 기능 : 십진 입력을 정수 단위로 변환해 지수·음수·공란·정밀도 초과를 거부한다.
export function invoiceDecimal(value: string, places: number): bigint {
  if (!new RegExp(`^\\d{1,9}(?:\\.\\d{1,${places}})?$`).test(value)) throw new Error(`Enter a non-negative number with up to ${places} decimal places.`);
  const [whole, fraction = ""] = value.split("."); return BigInt(whole!) * 10n ** BigInt(places) + BigInt(fraction.padEnd(places, "0"));
}
// 기능 : 양수 정수 비율을 센트 단위 half-up으로 계산한다.
export function invoiceRound(value: bigint, divisor: bigint) { return (value + divisor / 2n) / divisor; }
// 기능 : 저장 가능한 금액 한도를 검사하고 UI에 안전한 정수를 반환한다.
function safeMoney(value: bigint) { if (value > 99999999999n) throw new Error("Invoice amount exceeds the local limit."); return Number(value); }
// 기능 : 행별 금액·할인 후 과세를 분리한 목 계산 결과를 반환한다.
export function invoiceTotals(content: InvoiceContent) {
  const amounts = content.items.map(item => safeMoney(item.time ? BigInt(invoiceTimeAmount(item.time)) : invoiceRound(invoiceDecimal(item.quantity, 4) * invoiceDecimal(item.price, 2), 10000n)));
  const subtotal = safeMoney(amounts.reduce((sum, amount) => sum + BigInt(amount), 0n));
  const taxRate = invoiceDecimal(content.tax, 2); const discountRate = invoiceDecimal(content.discount, 2);
  if (taxRate > 10000n || discountRate > 10000n) throw new Error("Tax and discount must be from 0 to 100 percent.");
  const discount = safeMoney(invoiceRound(BigInt(subtotal) * discountRate, 10000n)); const taxable = subtotal - discount;
  const tax = safeMoney(invoiceRound(BigInt(taxable) * taxRate, 10000n));
  return { amounts, subtotal, discount, tax, total: safeMoney(BigInt(taxable + tax)) };
}
// 기능 : 파일은 로컬 2MB 지원 형식만 허용하며 실제 업로드하지 않는다.
export function invoiceFileError(file: Blob, imageOnly = false) {
  const types = imageOnly ? ["image/png", "image/jpeg", "image/webp"] : ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"];
  return !types.includes(file.type) ? "Choose a supported local file type." : file.size < 1 || file.size > 2 * 1024 * 1024 ? "Choose a non-empty file up to 2 MB." : "";
}
// 기능 : 신규 수동 항목에 문서별 독립 ID를 부여한다.
export function newInvoiceItem(documentId: string): InvoiceItem { return { id: `${documentId}:item:${crypto.randomUUID()}`, name: "", description: "", quantity: "1", price: "0", unit: "item", service: null }; }
// 기능 : 파일 Blob은 유지하고 편집 가능한 배열·서비스 출처를 독립 복사한다.
export function copyContent(content: InvoiceContent): InvoiceContent { return { ...content, items: content.items.map(item => ({ ...item, time: item.time?.map(entry => ({ ...entry })), service: item.service ? { ...item.service } : null })), header: content.header ? { ...content.header } : null, logo: content.logo ? { ...content.logo } : null, attachments: content.attachments.map(file => ({ ...file })) }; }
// 기능 : 항목·파일 ID와 입력을 검증한 뒤 저장할 문서 snapshot을 만든다.
export function validateInvoiceContent(input: InvoiceContent, documentId: string, workspaceId: string): InvoiceContent {
  const content = copyContent(input); const ids = new Set<string>(); const timeIds = new Set<string>();
  for (const item of content.items) {
    if (!item.id.startsWith(`${documentId}:item:`) || ids.has(item.id)) throw new Error("Invalid or duplicate item ID."); ids.add(item.id);
    if (!item.name.trim() || item.name.length > 200 || item.description.length > 5000) throw new Error("Please check the invoice for errors. Enter an item name (up to 200 characters).");
    if (!["fixed", "hour", "day", "item"].includes(item.unit)) throw new Error("Choose a supported unit.");
    if (item.service && (item.service.workspaceId !== workspaceId || !item.service.id.startsWith(`${workspaceId}:`) || item.service.currency !== "USD")) throw new Error("Service currency or workspace does not match this invoice.");
    validateTimeItem(item, workspaceId); for (const entry of item.time ?? []) { if (timeIds.has(entry.id)) throw new Error("A time record can only be included once per invoice."); timeIds.add(entry.id); }
    item.name = item.name.trim(); item.description = item.description.trim();
  }
  if (content.items.length > 100 || content.attachments.length > 10) throw new Error("Use up to 100 items and 10 local attachments.");
  // 기능 : 파일 종류와 문서별 ID를 검사하되 파일 이름을 관계 키로 사용하지 않는다.
  function checkFile(file: InvoiceFile | null, imageOnly: boolean) { if (!file) return; if (!file.id.startsWith(`${documentId}:file:`) || ids.has(file.id)) throw new Error("Invalid or duplicate file ID."); ids.add(file.id); const error = invoiceFileError(file.file, imageOnly); if (error) throw new Error(error); }
  checkFile(content.header, true); checkFile(content.logo, true); content.attachments.forEach(file => checkFile(file, false)); invoiceTotals(content); return content;
}
