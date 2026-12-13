import { expect, it } from "vitest";
import { calculateInvoice, createInvoiceDraft, decimalUnits, formatInvoiceAmount, validInvoiceDate, validateInvoice } from "./invoice-draft";

it("matches 10 + 15% = 11.50 and blank additions do not change the amount", () => {
  const seed = createInvoiceDraft();
  const draft = { ...seed, items: [{ id: "first", description: "Poster Design", quantity: "1", unitPrice: "10" }, ...seed.items] };
  const totals = calculateInvoice(draft);
  expect([totals.subtotal, totals.tax, totals.total].map(formatInvoiceAmount)).toEqual(["10.00", "1.50", "11.50"]);
  expect(totals.lines[1]?.cents).toBeNull(); expect(validateInvoice(draft)).toEqual([]);
  expect(calculateInvoice({ ...draft, items: seed.items }).total).toBe(0n);
});
it("uses documented decimal rounding and never loses cents at the allowed upper bound", () => {
  const seed = createInvoiceDraft();
  const totals = calculateInvoice({ ...seed, items: [{ id: "a", description: "Half cent", quantity: "0.5", unitPrice: "0.01" }, { id: "b", description: "Decimal", quantity: "3", unitPrice: "0.10" }] });
  expect(totals.subtotal).toBe(31n); expect(totals.tax).toBe(5n); expect(totals.total).toBe(36n);
  const large = calculateInvoice({ ...seed, items: [{ id: "max", description: "Boundary", quantity: "1000000", unitPrice: "1000000" }] });
  expect(formatInvoiceAmount(large.total)).toBe("1150000000000.00");
  expect(decimalUnits("1.005", 2)).toBeNull(); expect(decimalUnits("-1", 3)).toBeNull(); expect(decimalUnits("1e6", 2)).toBeNull(); expect(decimalUnits("1000001", 2)).toBeNull();
});
it("distinguishes partial rows, zero, blank rows and impossible calendar dates", () => {
  const seed = createInvoiceDraft();
  const partial = { ...seed, dueDate: "2024-02-30", items: [{ id: "x", description: "Draft", quantity: "", unitPrice: "-2" }] };
  expect(validateInvoice(partial).map(issue => issue.field)).toEqual(["dueDate", "x-quantity", "x-unitPrice"]);
  expect(validateInvoice({ ...seed, dueDate: "2024-02-29", items: [{ id: "x", description: "Free item", quantity: "0", unitPrice: "0" }] })).toEqual([]);
  expect(validateInvoice({ ...seed, items: [] }).map(issue => issue.field)).toEqual(["items"]);
});

// 기능 : 빈 문자열·잘못된 표기·정밀도·상한에서 기존 목 숫자 계약을 확인한다.
it("keeps invalid numeric drafts distinct from zero and accepted decimal strings", () => {
  for (const value of ["", "  ", "-1", "1e3", ".", "+1", "1,000", "1000000.01", "10000000"]) expect(decimalUnits(value, 2), value).toBeNull();
  expect(decimalUnits("0", 2)).toBe(0n); expect(decimalUnits(" 1.20 ", 2)).toBe(120n);
  expect(decimalUnits("1.", 2)).toBe(100n); expect(decimalUnits("0.001", 3)).toBe(1n);
  expect(decimalUnits("0.0001", 3)).toBeNull(); expect(decimalUnits("1.001", 2)).toBeNull();
  const seed = createInvoiceDraft();
  const draft = { ...seed, items: [{ id: "x", description: "Invalid amount", quantity: "1e3", unitPrice: "10" }] };
  expect(calculateInvoice(draft).lines[0]?.cents).toBeNull(); expect(validateInvoice(draft).map(issue => issue.field)).toEqual(["x-quantity"]);
});

// 기능 : 최대 행 금액 합계가 안전 정수 범위를 넘을 때도 기존 BigInt 계산과 표시를 유지한다.
it("keeps cent precision across one hundred maximum-valued rows", () => {
  const draft = { ...createInvoiceDraft(), items: Array.from({ length: 100 }, (_, index) => ({ id: `max-${index}`, description: "Boundary", quantity: "1000000", unitPrice: "1000000" })) };
  const total = calculateInvoice(draft);
  expect(formatInvoiceAmount(total.subtotal)).toBe("100000000000000.00");
  expect(formatInvoiceAmount(total.tax)).toBe("15000000000000.00");
  expect(formatInvoiceAmount(total.total)).toBe("115000000000000.00");
  expect(total.total).toBe(total.subtotal + total.tax);
});

// 기능 : 날짜 전용 인계가 윤년·하한·최대 연도와 시간 포함 문자열을 구분한다.
it("validates calendar-only dates without accepting timestamps", () => {
  for (const value of ["2024-02-29", "1900-01-01", "9999-12-31"]) expect(validInvoiceDate(value), value).toBe(true);
  for (const value of ["2023-02-29", "1900-02-29", "1899-12-31", "2024-04-31", "2024-02-15T00:00:00Z", "15/02/2024", ""]) expect(validInvoiceDate(value), value).toBe(false);
});

it("rounds the discount and then the tax without changing amount units for display currency", () => {
  const draft = {
    ...createInvoiceDraft(),
    discountRate: "33.33",
    taxRate: "8.25",
    currency: "JPY",
    items: [{ id: "x", description: "Test item", quantity: "1", unitPrice: "1.05" }],
  };
  const totals = calculateInvoice(draft);
  expect([totals.subtotal, totals.discount, totals.tax, totals.total]).toEqual([105n, 35n, 6n, 76n]);
  expect(calculateInvoice({ ...draft, currency: "USD" }).total).toBe(totals.total);
  expect(calculateInvoice({ ...draft, discountRate: "100" }).total).toBe(0n);
  expect(validateInvoice(draft)).toEqual([]);
  expect(validateInvoice({ ...draft, discountRate: "100.01", taxRate: "0.005" }).map(issue => issue.field)).toEqual([
    "invoice-discount-rate", "invoice-tax-rate",
  ]);
});
