import type { LedgerCurrency, LedgerData } from "./bookkeeping-types";
import { selectExpenseRows, type ExpenseChoices, type ExpenseFilters } from "./expense-filters";

export type ExpenseExportRow = { expenseId: string; revision: number; name: string; day: string; category: string; amountMinor: number; currency: LedgerCurrency };
export type ExpenseExport = { id: string; workspaceId: string; actorId: string; capturedAt: number; filters: ExpenseFilters; includePersonal: boolean; rows: ExpenseExportRow[]; emptyReason: "all" | "filters" | null; csv: string; byteLength: number };
export const expenseCsvColumns = ["Name", "Date", "Category", "Amount", "Currency"] as const;

// 기능 : 표시된 비용 열과 연결 ID만 복사하고 메모·파일·고객 개인정보는 제외한다.
export function expenseExportRows(data: LedgerData, filters: ExpenseFilters, choices: ExpenseChoices): ExpenseExportRow[] {
  return selectExpenseRows(data, filters, choices).map(row => ({ expenseId: row.id, revision: row.revision, name: row.name, day: row.day, category: data.categories.find(category => category.id === row.categoryId)?.name ?? "", amountMinor: row.amountMinor, currency: row.currency }));
}

// 기능 : 목 CSV 텍스트의 수식 접두를 완화하고 따옴표·줄바꿈을 큰따옴표 셀로 보존한다.
function csvCell(value: string) {
  let start = 0;
  while (start < value.length && (value.charCodeAt(start) <= 32 || /\s/u.test(value[start]!))) start++;
  const safe = /^[=+\-@＝＋－＠]/u.test(value.slice(start)) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

// 기능 : 한 비용 행의 정수 minor를 검증하고 소수 두 자리와 안전한 문자열 셀로 직렬화한다.
function expenseCsvLine(row: ExpenseExportRow) {
  if (!Number.isSafeInteger(row.amountMinor) || row.amountMinor < 0) throw new Error("Expense amount cannot be represented safely.");
  const amount = `${Math.floor(row.amountMinor / 100)}.${String(row.amountMinor % 100).padStart(2, "0")}`;
  return [row.name, row.day, row.category, amount, row.currency].map(csvCell).join(",");
}

// 기능 : UTF-8 BOM·열 순서·CRLF 목 계약의 CSV 문자열을 만들고 파일 시스템은 변경하지 않는다.
export function expenseCsv(rows: ExpenseExportRow[]) {
  const lines = rows.map(expenseCsvLine);
  return `\ufeff${[expenseCsvColumns.map(csvCell).join(","), ...lines].join("\r\n")}\r\n`;
}
