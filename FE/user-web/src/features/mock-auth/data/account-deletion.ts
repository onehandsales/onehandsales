import type { PreviewRuntime, PreviewScope } from "@/features/preview";

import type { AccountDeletion, DeletionIntent, DeletionReceipt } from "../model/account-deletion-types";

// 기능 : 비밀 입력 없이 본인의 확인 의도·완료 receipt만 보관하고 다른 도메인에는 쓰지 않는다.
export function createAccountDeletion(runtime: PreviewRuntime, prepare: (revision: number, signal: AbortSignal) => Promise<void>, finish: () => void): AccountDeletion {
  let sequence = 0;
  const intents = new Map<string, DeletionIntent>();
  const cancellations = new Map<string, AbortController>();
  const receipts = new Map<string, DeletionReceipt>();
  // 기능 : 같은 사용자·작업공간·접근 차수에 속하는 본인 요청만 허용한다.
  function guard(scope: PreviewScope) {
    const current = runtime.getSnapshot();
    if (!current.session || current.session.id !== scope.actorId || current.workspaceId !== scope.workspaceId || current.revision !== scope.revision) throw new DOMException("Account context changed", "AbortError");
    if (current.scenario === "denied") throw new Error("Account confirmation is unavailable in this access scenario.");
  }
  // 기능 : 모달 표시와 구분해 최초 유효 확인에서만 새 요청 ID를 발급한다.
  function begin(scope: PreviewScope) {
    guard(scope);
    const intent: DeletionIntent = { requestId: `account-confirmation-${++sequence}`, accountId: scope.actorId, scope: { ...scope } };
    intents.set(intent.requestId, intent); cancellations.set(intent.requestId, new AbortController()); return structuredClone(intent);
  }
  // 기능 : 실패 재시도의 고정 요청을 검증하고 한 번만 현재 로컬 세션을 종료한다.
  async function confirm(scope: PreviewScope, input: DeletionIntent, confirmed: boolean, signal: AbortSignal) {
    guard(scope); signal.throwIfAborted();
    const intent = intents.get(input.requestId);
    if (!confirmed) throw new Error("Use the fictional confirmation value shown in the dialog.");
    if (!intent || intent.accountId !== scope.actorId || input.accountId !== intent.accountId || input.scope.actorId !== scope.actorId || input.scope.workspaceId !== scope.workspaceId || input.scope.revision !== scope.revision || intent.scope.revision !== scope.revision) throw new Error("This account confirmation request is no longer available.");
    const cancellation = cancellations.get(intent.requestId);
    if (!cancellation) throw new DOMException("Account confirmation cancelled", "AbortError");
    const combined = AbortSignal.any([signal, cancellation.signal]);
    await prepare(scope.revision, combined); combined.throwIfAborted(); guard(scope);
    if (intents.get(intent.requestId) !== intent) throw new DOMException("Account confirmation cancelled", "AbortError");
    // 이유 : receipt와 세션 종료 사이에 await를 두지 않아 중복 완료·새 사용자 종료를 막는다.
    const receipt: DeletionReceipt = { ...intent, result: "local-confirmation", sessionRevision: runtime.getSnapshot().revision + 1 };
    receipts.set(intent.accountId, receipt); intents.delete(intent.requestId); cancellations.delete(intent.requestId);
    runtime.setSession(null, "account-confirmation"); finish();
    return structuredClone(receipt);
  }
  // 기능 : 닫힌 모달의 미확정 요청의 지연도 취소해 실패 상태 소비를 막고 완료 결과는 보존한다.
  function cancel(requestId: string) { cancellations.get(requestId)?.abort(); cancellations.delete(requestId); intents.delete(requestId); }
  // 기능 : 재진입한 본인에게만 마지막 확인 ID를 반환하며 계정 삭제 상태로 해석하지 않는다.
  function read(scope: PreviewScope) { guard(scope); const receipt = receipts.get(scope.actorId); return receipt ? structuredClone(receipt) : null; }
  // 기능 : 실행 경계 변경은 미확정 의도만 버리고 Reset에만 완료 기록을 초기화한다.
  function invalidate(reset: boolean) { cancellations.forEach(controller => controller.abort()); cancellations.clear(); intents.clear(); if (reset) { receipts.clear(); sequence = 0; } }
  return { begin, confirm, cancel, read, invalidate };
}
