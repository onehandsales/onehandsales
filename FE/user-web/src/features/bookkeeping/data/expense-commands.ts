import type { PreviewScope } from "@/features/preview";
import type { ProjectStore } from "@/features/projects";
import type { ExpenseDraft, LedgerData, LedgerExpense } from "../model/bookkeeping-types";
import { copyExpense, expenseValues } from "../model/expense-values";
type Boundary = { data(id: string): LedgerData; assertScope(scope: PreviewScope, write?: boolean): void; wait(scope: PreviewScope, signal: AbortSignal, write?: boolean): Promise<void>; failWrite(): void; publish(): void; nextId(): number };
type ExpenseAttempt = { input: ExpenseDraft; result?: LedgerExpense; signals: Map<AbortSignal, () => void> };
// 기능 : 최초 비용과 반복 설정만 원자 저장하며 프로젝트·청구·반복 회차 원본은 변경하지 않는다.
export function expenseCommands(boundary: Boundary, projects: ProjectStore) {
  const attempts = new Map<string, ExpenseAttempt>();
  // 기능 : 저장 성공·Reset에서 의도에 연결된 취소 listener를 모두 해제한다.
  function release(attempt: ExpenseAttempt) { for (const [signal, abort] of attempt.signals) signal.removeEventListener("abort", abort); attempt.signals.clear(); }
  // 기능 : 살아 있는 동일 의도 요청은 보존하고 모두 취소된 미저장 파일 snapshot만 폐기한다.
  function observe(key: string, attempt: ExpenseAttempt, signal: AbortSignal) {
    if (attempt.result || attempt.signals.has(signal)) return;
    // 기능 : 실패 후 닫기도 마지막 미저장 초안의 파일 참조를 해제한다.
    function abort() { signal.removeEventListener("abort", abort); attempt.signals.delete(signal); if (!attempt.result && !attempt.signals.size && attempts.get(key) === attempt) attempts.delete(key); }
    attempt.signals.set(signal, abort); signal.addEventListener("abort", abort, { once: true });
  }
  // 기능 : 재시도는 최초 입력을 고정하고 저장 직전 같은 작업공간의 분류·프로젝트를 재검증한다.
  async function createExpense(scope: PreviewScope, input: ExpenseDraft, intent: string, signal: AbortSignal) {
    boundary.assertScope(scope, true); signal.throwIfAborted(); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`; let attempt = attempts.get(key);
    if (!attempt) { expenseValues(input); attempt = { input: copyExpense(input), signals: new Map() }; attempts.set(key, attempt); }
    observe(key, attempt, signal);
    try { await boundary.wait(scope, signal, true); } catch (reason) { if (reason instanceof DOMException && reason.name === "AbortError") attempt.signals.get(signal)?.(); throw reason; }
    if (attempt.result) return copyExpense(attempt.result);
    const draft = attempt.input; const values = expenseValues(draft); const data = boundary.data(scope.workspaceId);
    const categoryId = draft.personal ? data.categories.find(row => row.group === "PERSONAL" && row.locked)?.id ?? null : draft.categoryId || null;
    if (!draft.personal && data.categories.some(row => row.id === categoryId && row.group === "PERSONAL")) throw new Error("Choose a business category or switch to Personal.");
    if (categoryId && !data.categories.some(row => row.id === categoryId && row.workspaceId === scope.workspaceId)) throw new Error("Category is unavailable in this workspace.");
    const project = !draft.personal && draft.projectId ? projects.current(scope, draft.projectId) : null;
    if (!draft.personal && draft.projectId && (!project || project.workspaceId !== scope.workspaceId)) throw new Error("Project is unavailable in this workspace.");
    boundary.failWrite(); const row: LedgerExpense = { ...values, id: `${scope.workspaceId}:ledger-expense-created-${boundary.nextId()}`, workspaceId: scope.workspaceId, revision: 0, categoryId, projectId: project?.id ?? null, clientId: project?.clientId ?? null, reimbursed: false };
    data.expenses.push(row); attempt.result = row; release(attempt); boundary.publish(); return copyExpense(row);
  }
  // 기능 : 프로젝트 선택지를 기존 도메인의 읽기 경계에서 조회한다.
  async function expenseProjects(scope: PreviewScope, signal: AbortSignal) { await boundary.wait(scope, signal); const rows = await projects.read(scope, signal); signal.throwIfAborted(); boundary.assertScope(scope); return rows; }
  // 기능 : 앱 Reset에서 모든 제출 의도·미저장 파일 참조·취소 listener를 초기화한다.
  function reset() { attempts.forEach(release); attempts.clear(); }
  return { createExpense, expenseProjects, reset };
}
