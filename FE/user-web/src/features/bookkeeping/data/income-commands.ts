import type { PreviewScope } from "@/features/preview";
import type { LedgerData, LedgerIncome } from "../model/bookkeeping-types";
import { incomeValues, type IncomeDraft } from "../model/income-values";
type Boundary = { data(id: string): LedgerData; assertScope(scope: PreviewScope, write?: boolean): void; wait(scope: PreviewScope, signal: AbortSignal, write?: boolean): Promise<void>; failWrite(): void; publish(): void; nextId(): number };
// 기능 : 수기 수입 생성·삭제의 최초 의도를 고정하고 청구서 입금 원본과 분리한다.
export function incomeCommands(boundary: Boundary) {
  const creates = new Map<string, { input: IncomeDraft; result?: LedgerIncome }>();
  const deletes = new Map<string, { id: string; saved: boolean }>();
  // 기능 : 실패 재시도와 중복 요청은 같은 수입 ID를 반환하고 의도적인 추가만 별도로 생성한다.
  async function createIncome(scope: PreviewScope, input: IncomeDraft, intent: string, signal: AbortSignal) {
    boundary.assertScope(scope, true); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`; let attempt = creates.get(key);
    if (!attempt) { incomeValues(input); attempt = { input: { ...input } }; creates.set(key, attempt); }
    await boundary.wait(scope, signal, true); if (attempt.result) return { ...attempt.result }; boundary.failWrite();
    const row: LedgerIncome = { ...incomeValues(attempt.input), id: `${scope.workspaceId}:ledger-income-created-${boundary.nextId()}`, workspaceId: scope.workspaceId, source: "manual", invoiceId: null, receiptId: null, clientId: null, projectId: null };
    boundary.data(scope.workspaceId).incomes.push(row); attempt.result = row; boundary.publish(); return { ...row };
  }
  // 기능 : 최초 수기 대상 ID만 제거하며 재시도·재조회로 다른 수입이나 입금을 변경하지 않는다.
  async function deleteIncome(scope: PreviewScope, id: string, intent: string, signal: AbortSignal) {
    boundary.assertScope(scope, true); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`; let attempt = deletes.get(key);
    if (!attempt) {
      const row = boundary.data(scope.workspaceId).incomes.find(value => value.id === id && value.workspaceId === scope.workspaceId && value.source === "manual");
      if (!row) throw new Error("Manual income is unavailable. Invoice payments cannot be deleted here.");
      attempt = { id, saved: false }; deletes.set(key, attempt);
    }
    await boundary.wait(scope, signal, true); if (attempt.saved) return attempt.id;
    const data = boundary.data(scope.workspaceId); const index = data.incomes.findIndex(row => row.id === attempt.id && row.source === "manual");
    if (index < 0) throw new Error("This income was already removed by another request. Reload the list.");
    boundary.failWrite(); data.incomes.splice(index, 1); attempt.saved = true; boundary.publish(); return attempt.id;
  }
  // 기능 : 앱 Reset에서만 수입 제출·삭제 이력을 초기화한다.
  function reset() { creates.clear(); deletes.clear(); }
  return { createIncome, deleteIncome, reset };
}
