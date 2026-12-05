import type { InvoiceDefaults, InvoicePresentation, InvoiceRecord } from "./invoice-types";

// 기능 : 비어 있는 숫자와 실제 0을 구분하고 명시한 목 입력 범위를 검증한다.
export function validateInvoiceDefaults(input: InvoiceDefaults): InvoiceDefaults {
  const errors = invoiceDefaultErrors(input); if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  return { ...input, lateFee: input.lateFee.trim(), taxRate: input.taxRate.trim(), dueDays: input.dueDays.trim(), taxId: input.taxId.trim(), note: input.note.trim() };
}
// 기능 : 기존 기본값 검증을 필드별 오류와 저장소에서 동일하게 소비한다.
export function invoiceDefaultErrors(input: InvoiceDefaults): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [key, label] of [["lateFee", "Late fee"], ["taxRate", "Tax rate"]] as const) {
    const value = input[key].trim();
    if (value && (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > 100)) errors[key] = `${label} must be empty or a number from 0 to 100 with up to 2 decimal places.`;
  }
  const days = input.dueDays.trim();
  if (days && (!/^\d+$/.test(days) || Number(days) > 3650)) errors.dueDays = "Days until due must be empty or a whole number from 0 to 3650.";
  if (input.taxId.trim().length > 100) errors.taxId = "Use up to 100 characters for Tax ID.";
  if (input.note.trim().length > 5000) errors.note = "Use up to 5000 characters for the note.";
  return errors;
}
// 기능 : URL·비정상 호출로 들어온 표시 설정도 저장 전에 허용값을 검증한다.
export function validateInvoicePresentation(values: InvoicePresentation): InvoicePresentation {
  if (!["Studio", "Foundation", "Classic"].includes(values.layout) || !["Side-By-Side", "Single-Column"].includes(values.paymentLayout)) throw new Error("Choose a supported invoice and payment layout.");
  for (const [key, value] of Object.entries(values)) if (key !== "layout" && key !== "paymentLayout" && typeof value !== "boolean") throw new Error("Invalid invoice display option.");
  return { ...values };
}
// 기능 : 원시 정수 금액을 USD 표시로만 변환하고 저장값은 변경하지 않는다.
export function invoiceMoney(minor: number, currency = "USD") { return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(minor / 100); }
// 기능 : 날짜 전용 문자열을 시간대 이동 없이 원본 목록 형식으로 표시한다.
export function invoiceDate(day: string) { return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`)); }
// 기능 : 동일 이름을 합치지 않고 ID 필터·문자 검색·날짜 및 번호 정렬을 적용한다.
export function selectInvoices(rows: InvoiceRecord[], search: string, project: string, sort: string, order: string) {
  const needle = search.trim().toLocaleLowerCase("en-US");
  // 기능 : 같은 정렬 값은 ID로 안정적인 순서를 유지한다.
  function compare(a: InvoiceRecord, b: InvoiceRecord) {
    const value = sort === "number" ? Number(a.number) - Number(b.number) : (sort === "due" ? a.due.localeCompare(b.due) : a.issued.localeCompare(b.issued));
    return (value || a.id.localeCompare(b.id)) * (order === "asc" ? 1 : -1);
  }
  return rows.filter(row => (!project || row.projectId === project) && `${row.number} ${row.clientName} ${row.projectName}`.toLocaleLowerCase("en-US").includes(needle)).sort(compare);
}
