import type { PreviewScope } from "@/features/preview";
import type { LedgerData, LedgerExpense } from "../model/bookkeeping-types";
import { parseExpenseCsv, validateExpenseCsv, type CsvImportInput, type CsvImportReceipt, type CsvIssue } from "../model/expense-csv";
import { copyExpense, expenseValues } from "../model/expense-values";
type Boundary = { data(id: string): LedgerData; assertScope(scope: PreviewScope, write?: boolean): void; wait(scope: PreviewScope, signal: AbortSignal, write?: boolean): Promise<void>; failWrite(): void; publish(): void; nextId(): number; read(scope: PreviewScope, signal: AbortSignal): Promise<LedgerData> };
export class ExpenseCsvError extends Error {
  // 기능 : 원본 파일 내용 없이 실제 행별 검증 오류만 UI에 전달한다.
  constructor(public issues: CsvIssue[]) { super("Sorry, we failed to import your expenses. Fix your CSV file and try again."); }
}
// 기능 : 동일 요청은 한 번만 원자 저장하고 파일명·내용이 같은 새 의도는 독립 비용으로 저장한다.
export function expenseImportCommands(boundary: Boundary) {
  const attempts = new Map<string, { input: CsvImportInput; receipt?: CsvImportReceipt }>();
  // 기능 : 최초 요청의 파일 버전·본문·매핑을 고정하고 전 행 검증 후 한 번에 확정한다.
  async function importExpenses(scope: PreviewScope, input: CsvImportInput, intent: string, signal: AbortSignal) {
    boundary.assertScope(scope, true);
    if (!intent) throw new Error("Invalid import request.");
    const key = `${scope.workspaceId}:${scope.actorId}:${intent}`;
    let attempt = attempts.get(key); if (!attempt) { if (!input.fileId || !input.fileName.trim() || input.fileName.length > 255) throw new Error("Invalid import file name or version."); attempt = { input: structuredClone(input) }; attempts.set(key, attempt); }
    await boundary.wait(scope, signal, true);
    if (attempt.receipt) return structuredClone(attempt.receipt);
    const selected = attempt.input, parsed = parseExpenseCsv(selected.text), validation = validateExpenseCsv(parsed, selected.mapping);
    if (validation.issues.length) throw new ExpenseCsvError(validation.visibleIssues);
    boundary.failWrite(); signal.throwIfAborted(); boundary.assertScope(scope, true);
    const rows: LedgerExpense[] = validation.rows.map(({ source, draft }) => ({ ...expenseValues(draft), id: `${scope.workspaceId}:ledger-expense-created-${boundary.nextId()}`, workspaceId: scope.workspaceId, revision: 0, categoryId: null, projectId: null, clientId: null, reimbursed: false, billingStatus: "unbilled", importSource: { requestId: intent, fileId: selected.fileId, recordId: source.id, line: source.line } }));
    const receipt: CsvImportReceipt = { id: intent, actorId: scope.actorId, workspaceId: scope.workspaceId, fileId: selected.fileId, fileName: selected.fileName, expenseIds: rows.map(row => row.id) };
    boundary.data(scope.workspaceId).expenses.push(...rows); attempt.receipt = receipt; boundary.publish(); return structuredClone(receipt);
  }
  // 기능 : 저장 영수증의 비용 ID를 현재 장부에서 재조회하며 조회 실패가 저장 취소로 해석되지 않게 한다.
  async function readExpenseImport(scope: PreviewScope, intent: string, signal: AbortSignal) {
    const data = await boundary.read(scope, signal); boundary.assertScope(scope);
    const receipt = attempts.get(`${scope.workspaceId}:${scope.actorId}:${intent}`)?.receipt;
    if (!receipt) throw new Error("This saved import is unavailable in the current account and workspace.");
    const rows = receipt.expenseIds.map(id => data.expenses.find(row => row.id === id));
    if (rows.some(row => !row)) throw new Error("Saved expenses could not be read. Retry the lookup without importing again.");
    return { receipt: structuredClone(receipt), expenses: rows.map(row => copyExpense(row!)) };
  }
  // 기능 : 앱 Reset에서만 요청 중복 방지 기록을 비운다.
  function reset() { attempts.clear(); }
  return { importExpenses, readExpenseImport, reset };
}
