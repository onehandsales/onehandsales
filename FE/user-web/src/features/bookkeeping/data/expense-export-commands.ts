import type { PreviewScope } from "@/features/preview";
import type { LedgerData } from "../model/bookkeeping-types";
import { expenseCsv, expenseExportRows, type ExpenseExport } from "../model/expense-export";
import { validateExpenseFilters, type ExpenseChoices, type ExpenseFilters } from "../model/expense-filters";

type Boundary = { assertScope(scope: PreviewScope): void; read(scope: PreviewScope, signal: AbortSignal): Promise<LedgerData>; expenseChoices(scope: PreviewScope, signal: AbortSignal): Promise<ExpenseChoices>; wait(scope: PreviewScope, signal: AbortSignal): Promise<void>; failWrite(): void; currentTime(): number };
type Attempt = { filters: ExpenseFilters; snapshot?: ExpenseExport; ready: boolean };

// 기능 : 내보내기 조건·snapshot·준비 결과를 메모리에 고정하고 기존 거래에는 쓰지 않는다.
export function expenseExportCommands(boundary: Boundary) {
  const attempts = new Map<string, Attempt>();
  // 기능 : 동일 실행 문맥의 최초 요청을 재사용하며 다른 작업공간·사용자 요청을 격리한다.
  function key(scope: PreviewScope, intent: string) { return `${scope.workspaceId}:${scope.actorId}:${scope.revision}:${intent}`; }
  // 기능 : 첫 성공 조회의 모든 필터 결과를 고정하고 생성 실패 재시도와 중복 클릭에 같은 준비 ID를 반환한다.
  async function prepareExpenseExport(scope: PreviewScope, input: ExpenseFilters, intent: string, signal: AbortSignal): Promise<ExpenseExport> {
    boundary.assertScope(scope); signal.throwIfAborted();
    const requestKey = key(scope, intent); let attempt = attempts.get(requestKey);
    if (!attempt) { validateExpenseFilters(input); attempt = { filters: structuredClone(input), ready: false }; attempts.set(requestKey, attempt); }
    // 1. 조회가 성공한 시점의 값만 복사하며 재시도에서 조건·대상·내용을 다시 선택하지 않는다.
    if (!attempt.snapshot) {
      const [data, choices] = await Promise.all([boundary.read(scope, signal), boundary.expenseChoices(scope, signal)]);
      signal.throwIfAborted(); boundary.assertScope(scope);
      if (!attempt.snapshot) {
        const rows = expenseExportRows(data, attempt.filters, choices);
        if (rows.some(row => !data.expenses.some(source => source.id === row.expenseId && source.workspaceId === scope.workspaceId))) throw new Error("Expense is outside this workspace.");
        const csv = expenseCsv(rows);
        attempt.snapshot = { id: `${scope.workspaceId}:expense-export:${intent}`, workspaceId: scope.workspaceId, actorId: scope.actorId, filters: structuredClone(attempt.filters), capturedAt: boundary.currentTime(), includePersonal: data.includePersonal, rows, csv, byteLength: new TextEncoder().encode(csv).length, emptyReason: rows.length ? null : data.expenses.length ? "filters" : "all" };
      }
    }
    // 2. 준비 완료만 저장하며 브라우저 다운로드·외부 파일 생성은 실행하지 않는다.
    await boundary.wait(scope, signal);
    if (!attempt.ready) {
      try { boundary.failWrite(); } catch { throw new Error("Unable to generate the file. Your original request is preserved. Please retry."); }
      attempt.ready = true;
    }
    return structuredClone(attempt.snapshot);
  }
  // 기능 : 준비된 요청 ID의 메모리 내용만 재조회하며 파일 수신 성공으로 표시하지 않는다.
  async function readExpenseExport(scope: PreviewScope, intent: string, signal: AbortSignal) {
    await boundary.wait(scope, signal); const attempt = attempts.get(key(scope, intent));
    if (!attempt?.ready || !attempt.snapshot) throw new Error("This prepared export is unavailable in the current context.");
    return structuredClone(attempt.snapshot);
  }
  // 기능 : 앱 Reset 시 내보내기 메모리와 재시도 의도를 제거한다.
  function reset() { attempts.clear(); }
  return { prepareExpenseExport, readExpenseExport, reset };
}
