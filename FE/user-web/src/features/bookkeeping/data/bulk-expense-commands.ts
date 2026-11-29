import type { PreviewScope } from "@/features/preview";
import type { BulkExpenseInput, LedgerData, LedgerExpense } from "../model/bookkeeping-types";
import { copyExpense } from "../model/expense-values";
type Boundary = { data(id: string): LedgerData; assertScope(scope: PreviewScope, write?: boolean): void; wait(scope: PreviewScope, signal: AbortSignal, write?: boolean): Promise<void>; failWrite(): void; publish(): void };
// 기능 : 고정 ID·revision의 선택 집합을 모두 검증한 후 분류만 원자 갱신한다.
export function bulkExpenseCommands(boundary: Boundary) {
  const attempts = new Map<string, { input: BulkExpenseInput; result?: LedgerExpense[] }>();
  // 기능 : 재시도 시 다른 대상/분류를 읽지 않고 최초 변경 의도로 충돌과 중복을 검사한다.
  async function bulkExpenses(scope: PreviewScope, input: BulkExpenseInput, intent: string, signal: AbortSignal) {
    boundary.assertScope(scope, true); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`; let attempt = attempts.get(key);
    if (!attempt) { if (!input.targets.length || new Set(input.targets.map(row => row.id)).size !== input.targets.length) throw new Error("Select distinct expenses to edit."); attempt = { input: structuredClone(input) }; attempts.set(key, attempt); }
    await boundary.wait(scope, signal, true); if (attempt.result) return attempt.result.map(copyExpense);
    const command = attempt.input; const data = boundary.data(scope.workspaceId);
    const category = command.personal ? data.categories.find(row => row.group === "PERSONAL" && row.locked) : data.categories.find(row => row.id === command.categoryId && row.group !== "PERSONAL");
    if ((command.personal || command.categoryId) && (!category || category.workspaceId !== scope.workspaceId)) throw new Error("Choose an available category in this workspace.");
    const rows = command.targets.map(target => { const row = data.expenses.find(value => value.id === target.id && value.workspaceId === scope.workspaceId); if (!row || row.revision !== target.revision) throw new Error("An expense changed or is unavailable. Nothing was updated. Cancel editing and select again."); if (row.reimbursed || row.billingStatus === "billed") throw new Error("Billed or reimbursed expenses cannot be bulk edited in this mock. Nothing was updated."); return row; });
    boundary.failWrite(); const updated = rows.map(row => ({ ...row, categoryId: category?.id ?? null, personal: command.personal, billable: command.personal ? false : row.billable, revision: row.revision + 1 }));
    const byId = new Map(updated.map(row => [row.id, row])); data.expenses = data.expenses.map(row => byId.get(row.id) ?? row); attempt.result = updated.map(copyExpense); boundary.publish(); return updated.map(copyExpense);
  }
  // 기능 : 앱 Reset에서만 완료/실패 일괄 요청 이력을 폐기한다.
  function reset() { attempts.clear(); }
  return { bulkExpenses, reset };
}
