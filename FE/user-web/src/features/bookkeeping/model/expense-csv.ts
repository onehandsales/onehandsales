import { ledgerDay } from "./bookkeeping-values";
import { expenseValues, initialExpense, ledgerAmount } from "./expense-values";
import type { ExpenseDraft, LedgerCurrency } from "./bookkeeping-types";

export const csvFields = ["Name", "Amount", "Date", "Billable", "Currency"] as const;
export type CsvField = typeof csvFields[number];
export type CsvMapping = Record<CsvField, string>;
export type CsvRecord = { id: string; line: number; cells: string[] };
export type ExpenseCsv = { columns: { id: string; name: string }[]; records: CsvRecord[] };
export type CsvSelection = { id: string; name: string; text: string; parsed: ExpenseCsv };
export type CsvImportInput = { fileId: string; fileName: string; text: string; mapping: CsvMapping };
export type CsvIssue = { recordId: string; line: number; field: CsvField; message: string };
export type CsvImportReceipt = { id: string; actorId: string; workspaceId: string; fileId: string; fileName: string; expenseIds: string[] };
export const emptyCsvMapping: CsvMapping = { Name: "", Amount: "", Date: "", Billable: "", Currency: "" };

// 기능 : UTF-8 쉼표 CSV를 파싱하면서 레코드 ID와 시작 물리 줄을 별도로 보존한다.
export function parseExpenseCsv(source: string): ExpenseCsv {
  if (!source || new TextEncoder().encode(source).length > 2 * 1024 * 1024) throw new Error("Choose a non-empty CSV up to 2 MB.");
  const text = source.replace(/^\uFEFF/, "");
  if (Array.from(text).some(char => { const code = char.charCodeAt(0); return code < 32 && code !== 10 && code !== 13 || code === 127 || code === 65533; })) throw new Error("Use UTF-8, comma-separated CSV without control characters.");
  const rows: CsvRecord[] = []; let cells: string[] = [], cell = "", quoted = false, closed = false, touched = false, line = 1, start = 1;
  // 기능 : 빈 셀을 보존하고 열 수와 셀 길이 한도를 즉시 검사한다.
  function finishCell() { if (cell.length > 10000 || cells.length >= 50) throw new Error("CSV supports up to 50 columns and 10,000 characters per cell."); cells.push(cell); cell = ""; closed = false; }
  // 기능 : 완전히 빈 물리 행만 건너뛰고 인용된 빈 셀·구분자로 만든 빈 셀은 유지한다.
  function finishRow() { if (touched || cells.length || cell) { finishCell(); rows.push({ id: `record:${rows.length + 1}`, line: start, cells }); if (rows.length > 1001) throw new Error("Import up to 1,000 data records at a time."); } cells = []; cell = ""; touched = false; closed = false; }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else { quoted = false; closed = true; } }
      else if (ch === "\r" || ch === "\n") { if (ch === "\r" && text[i + 1] === "\n") i++; cell += "\n"; line++; }
      else cell += ch;
    } else if (ch === ",") { finishCell(); touched = true; }
    else if (ch === "\r" || ch === "\n") { if (ch === "\r" && text[i + 1] === "\n") i++; finishRow(); line++; start = line; }
    else if (ch === '"' && !cell && !closed) { quoted = true; touched = true; }
    else { if (closed || ch === '"') throw new Error(`Malformed CSV near line ${line}. Check quotation marks.`); cell += ch; touched = true; }
    if (cell.length > 10000) throw new Error("Keep each CSV cell within 10,000 characters.");
  }
  if (quoted) throw new Error("Malformed CSV: unclosed quoted field."); finishRow();
  const header = rows.shift();
  if (!header || header.cells.length < 3) throw new Error("Use a comma-separated header with at least three columns.");
  if (!rows.length) throw new Error("The CSV contains no data records.");
  for (const row of rows) if (row.cells.length !== header.cells.length) throw new Error(`Line ${row.line} has ${row.cells.length} columns; expected ${header.cells.length}.`);
  return { columns: header.cells.map((name, i) => ({ id: `column:${i}`, name })), records: rows };
}

// 기능 : 열 이름 대신 위치 ID로 매핑을 검사하며 동일 열의 복수 사용은 허용한다.
export function csvMappingComplete(csv: ExpenseCsv, mapping: CsvMapping) {
  return csvFields.every(field => mapping[field] ? csv.columns.some(column => column.id === mapping[field]) : field === "Billable" || field === "Currency");
}
// 기능 : 샘플과 검증이 같은 선택 열의 원시 문자열을 사용하도록 한다.
export function csvValue(csv: ExpenseCsv, row: CsvRecord, mapping: CsvMapping, field: CsvField) { const index = csv.columns.findIndex(column => column.id === mapping[field]); return index < 0 ? "" : row.cells[index] ?? ""; }

// 기능 : 모든 행을 검증하고 Billable 우선 오류 표시와 원자 저장용 비용 값을 분리한다.
export function validateExpenseCsv(csv: ExpenseCsv, mapping: CsvMapping) {
  if (!csvMappingComplete(csv, mapping)) throw new Error("Map Name, Amount and Date to available columns.");
  const issues: CsvIssue[] = [], rows: { source: CsvRecord; draft: ExpenseDraft }[] = [];
  for (const row of csv.records) {
    // 기능 : 오류에 실패한 실제 레코드와 필드를 연결한다.
    function issue(field: CsvField, message: string) { issues.push({ recordId: row.id, line: row.line, field, message }); }
    const name = csvValue(csv, row, mapping, "Name").trim(), amount = csvValue(csv, row, mapping, "Amount").trim(), day = csvValue(csv, row, mapping, "Date").trim();
    const billable = csvValue(csv, row, mapping, "Billable").trim().toLowerCase(), currency = csvValue(csv, row, mapping, "Currency").trim().toUpperCase() || "USD";
    if (!["", "true", "false"].includes(billable)) issue("Billable", "Billable value must be blank, true or false.");
    if (!name || name.length > 200) issue("Name", "Name must contain 1–200 characters.");
    try { ledgerAmount(amount); } catch { issue("Amount", "Amount must be greater than 0, up to 999999999.99, with at most two decimal places."); }
    if (!ledgerDay(day)) issue("Date", "Date must be a valid YYYY-MM-DD between 1900-01-01 and 2100-12-31.");
    if (!["USD", "EUR", "GBP"].includes(currency)) issue("Currency", "Currency must be USD, EUR or GBP in this local preview.");
    rows.push({ source: row, draft: { ...initialExpense(0), name, amount, day, currency: currency as LedgerCurrency, billable: billable === "true" } });
  }
  if (!issues.length) rows.forEach(row => expenseValues(row.draft));
  const billableIssues = issues.filter(issue => issue.field === "Billable");
  return { rows, issues, visibleIssues: billableIssues.length ? billableIssues : issues };
}
