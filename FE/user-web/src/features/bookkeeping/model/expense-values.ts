import { ledgerDay } from "./bookkeeping-values";
import type { ExpenseDraft, LedgerExpense, LedgerFile } from "./bookkeeping-types";
export class ExpenseValidationError extends Error {
  // 기능 : 입력 오류와 첫 초점 대상 필드를 같은 검증 결과로 전달한다.
  constructor(public field: keyof ExpenseDraft, message: string) { super(message); }
}
// 기능 : 검증 가능한 시계로 신규 비용 날짜를 만들며 placeholder를 실제 입력으로 쓰지 않는다.
export function initialExpense(now: number): ExpenseDraft { return { name: "", amount: "", currency: "USD", day: new Date(now).toISOString().slice(0, 10), categoryId: "", personal: false, billable: false, projectId: "", recurring: false, interval: "", unit: "", note: "", attachment: null }; }
// 기능 : 명시한 목 범위의 양수 금액을 소수 문자열에서 정수 센트로 변환한다.
export function ledgerAmount(value: string) { if (!/^\d{1,9}(\.\d{1,2})?$/.test(value.trim())) throw new Error("Enter a positive amount with up to two decimal places."); const [whole, fraction = ""] = value.trim().split("."); const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0")); if (amount <= 0) throw new Error("Enter an amount greater than 0."); return amount; }
// 기능 : 기존 로컬 파일 정책에 따라 2 MB 이하 이미지만 메모리에 허용한다.
export function expenseFileError(file: Blob) { return !["image/png", "image/jpeg", "image/webp"].includes(file.type) ? "Choose a PNG, JPEG or WebP image." : file.size < 1 || file.size > 2 * 1024 * 1024 ? "Choose a non-empty image up to 2 MB." : ""; }
// 기능 : 원본 객체와 다른 요청에 속한 첨부 ID를 섞지 않고 파일 내용을 검증한다.
export function expenseAttachment(value: LedgerFile | null) { if (!value) return; if (!(value.file instanceof Blob) || !value.id.startsWith("ledger-file:") || !value.name.trim() || value.name.length > 200) throw new Error("Invalid expense image."); const error = expenseFileError(value.file); if (error) throw new Error(error); }
// 기능 : 변경 가능한 첨부 메타데이터는 복사하고 불변 Blob만 메모리 참조로 유지한다.
export function copyExpense<T extends { attachment?: LedgerFile | null }>(value: T): T { const copy = structuredClone({ ...value, attachment: null }); return { ...copy, attachment: value.attachment ? { ...value.attachment } : value.attachment }; }
// 기능 : 저장 전 오류를 검사하고 숨겨진 반복 입력은 초안에만 보존한다.
export function expenseValues(input: ExpenseDraft) {
  if (!input.name.trim() || input.name.trim().length > 200) throw new ExpenseValidationError("name", "Enter an expense name of 1–200 characters.");
  let amountMinor: number; try { amountMinor = ledgerAmount(input.amount); } catch (reason) { throw new ExpenseValidationError("amount", (reason as Error).message); }
  if (!["USD", "EUR", "GBP"].includes(input.currency)) throw new ExpenseValidationError("currency", "Choose a supported currency.");
  if (!ledgerDay(input.day)) throw new ExpenseValidationError("day", "Enter a valid date between 1900-01-01 and 2100-12-31.");
  if (input.recurring && (!/^[1-9]\d{0,3}$/.test(input.interval) || Number(input.interval) > 9999)) throw new ExpenseValidationError("interval", "Please enter a time greater than 0 to the recurring option.");
  if (input.recurring && !["days", "weeks", "months", "years"].includes(input.unit)) throw new ExpenseValidationError("unit", "Choose a repeat unit.");
  if (input.note.length > 5000) throw new ExpenseValidationError("note", "Keep the note within 5,000 characters.");
  try { expenseAttachment(input.attachment); } catch (reason) { throw new ExpenseValidationError("attachment", (reason as Error).message); }
  return { name: input.name.trim(), amountMinor, currency: input.currency, day: input.day, personal: input.personal, billable: !input.personal && input.billable, recurring: input.recurring ? { interval: Number(input.interval), unit: input.unit as "days" | "weeks" | "months" | "years" } : null, note: input.note, attachment: input.attachment, hasReceipt: !!input.attachment };
}

// 기능 : 청구·환급 이력이 있는 비용은 원본 거래를 유지한다.
export function canEditExpense(row: LedgerExpense) {
  return !row.reimbursed && row.billingStatus !== "billed";
}

// 기능 : 저장된 값을 초안으로 복구하고 개인용 고정 분류는 업무용 선택에 가져오지 않는다.
export function expenseDraftFromRow(row: LedgerExpense): ExpenseDraft {
  return {
    name: row.name,
    amount: (row.amountMinor / 100).toFixed(2),
    currency: row.currency,
    day: row.day,
    categoryId: row.personal ? "" : row.categoryId ?? "",
    personal: row.personal,
    billable: row.billable,
    projectId: row.projectId ?? "",
    recurring: !!row.recurring,
    interval: row.recurring ? String(row.recurring.interval) : "",
    unit: row.recurring?.unit ?? "",
    note: row.note,
    attachment: row.attachment ?? null,
  };
}
