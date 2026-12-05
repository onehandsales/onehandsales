import { PreviewError, type PreviewScope, type Scenario } from "@/features/preview";
import type { BankAttempt, BankStatus } from "../model/bank-connection";

type Dependencies = {
  assertOwner(scope: PreviewScope): void;
  wait(scope: PreviewScope, signal: AbortSignal): Promise<void>;
  scenario(): Scenario;
};
// 기능 : 은행 소개 이후의 가상 시도만 저장하며 연결·계좌·거래를 생성하지 않는다.
export function bankConnectionCommands(deps: Dependencies) {
  const attempts = new Map<string, BankAttempt>();
  const latest = new Map<string, BankAttempt>();
  const running = new Map<string, { promise: Promise<BankAttempt> | null }>();
  let sequence = 0; let readFailed = false; let writeFailed = false;
  // 기능 : 마지막 시도는 사용자와 작업공간에 귀속시키고 동명 객체를 합치지 않는다.
  function ownerKey(scope: PreviewScope) { return `${scope.workspaceId}:${scope.actorId}`; }
  // 기능 : 재시도 의도는 실행 문맥까지 고정해 이전 권한의 요청을 재사용하지 않는다.
  function requestKey(scope: PreviewScope, intent: string) { return `${ownerKey(scope)}:${scope.revision}:${intent}`; }
  // 기능 : 거래 조회와 독립적으로 미연결 상태와 해당 사용자의 마지막 시도만 복사한다.
  async function readBankStatus(scope: PreviewScope, signal: AbortSignal): Promise<BankStatus> {
    await deps.wait(scope, signal);
    if (deps.scenario() === "read-error" && !readFailed) { readFailed = true; throw new PreviewError("read", "Unable to load bank connection status. Please retry."); }
    return { workspaceId: scope.workspaceId, actorId: scope.actorId, provider: "plaid", connected: false, connectionId: null, accountIds: [], lastAttempt: latest.has(ownerKey(scope)) ? { ...latest.get(ownerKey(scope))! } : null };
  }
  // 기능 : 최초 요청 ID를 고정하고 중복 실행은 공유하며 후속 인증 없이 미연결 경계로 종료한다.
  async function continueBank(scope: PreviewScope, intent: string, signal: AbortSignal): Promise<BankAttempt> {
    // 1. 권한·취소를 확인한 뒤 시도만 만들고 금융 연결 결과는 만들지 않는다.
    deps.assertOwner(scope); signal.throwIfAborted();
    if (!intent.trim()) throw new Error("A local connection intent is required.");
    const key = requestKey(scope, intent); const pending = running.get(key);
    if (pending) { const result = await pending.promise!; signal.throwIfAborted(); deps.assertOwner(scope); return { ...result }; }
    let attempt = attempts.get(key);
    if (!attempt) {
      attempt = { id: `${ownerKey(scope)}:bank-attempt-${++sequence}`, workspaceId: scope.workspaceId, actorId: scope.actorId, provider: "plaid", phase: "pending", continueRequested: true };
      attempts.set(key, attempt); latest.set(ownerKey(scope), attempt);
    }
    if (attempt.phase === "cancelled" || attempt.phase === "unsupported") return { ...attempt };
    attempt.phase = "pending";
    const target = attempt; const request: { promise: Promise<BankAttempt> | null } = { promise: null };
    // 기능 : 같은 시도의 지연·실패·취소만 정리하고 Reset 뒤 새 요청의 잠금은 보존한다.
    async function execute() {
      try {
        await deps.wait(scope, signal); deps.assertOwner(scope);
        if (target.phase !== "pending") throw new DOMException("Bank attempt cancelled", "AbortError");
        if (deps.scenario() === "write-error" && !writeFailed) { writeFailed = true; target.phase = "failed"; }
        else target.phase = "unsupported";
        return { ...target };
      } catch (reason) { if (target.phase === "pending") target.phase = "cancelled"; throw reason; }
      finally { if (running.get(key) === request) running.delete(key); }
    }
    // 2. 첫 시도의 Promise를 재사용하며 실패 재시도는 같은 객체·ID를 유지한다.
    running.set(key, request); request.promise = execute(); return request.promise;
  }
  // 기능 : 현재 시도의 닫기만 기록하고 실패·미지원 결과나 저장된 장부는 지우지 않는다.
  function cancelBank(scope: PreviewScope, intent: string) {
    const attempt = attempts.get(requestKey(scope, intent));
    if (attempt?.phase === "pending") attempt.phase = "cancelled";
  }
  // 기능 : 문맥 교체는 진행 중 시도를 취소하고 새 시나리오의 실패 주입을 초기화한다.
  function invalidate() { attempts.forEach(attempt => { if (attempt.phase === "pending") attempt.phase = "cancelled"; }); readFailed = false; writeFailed = false; }
  // 기능 : 사용자 Reset에서만 가상 시도 메모리를 비운다.
  function reset() { invalidate(); attempts.clear(); latest.clear(); running.clear(); sequence = 0; }
  return { readBankStatus, continueBank, cancelBank, invalidate, reset };
}
