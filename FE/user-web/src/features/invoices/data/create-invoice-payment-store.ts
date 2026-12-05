import { invitationAccess, PreviewError, type PreviewRuntime, type PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import type { InvoicePaymentStore, MockStripeAccount, PaymentAttempt, PaymentConnection, PaymentScenario, PaymentState } from "../model/payment-types";

// 기능 : 실제 인증 정보 없이 가상 연결 시도·카드 설정을 검증 가능한 시계와 메모리에서 관리한다.
export function createInvoicePaymentStore(runtime: PreviewRuntime, now: () => number = Date.now): InvoicePaymentStore {
  const connections = new Map<string, PaymentConnection>(); const attempts = new Map<string, PaymentAttempt>(); const active = new Map<string, string>(); const listeners = new Set<() => void>(); const receipts = new Map<string, PaymentConnection>();
  let state: PaymentState = { contextRevision: 0, version: 0, scenario: "normal" }; let generation = 0; let failed = false; let previous = runtime.getSnapshot();
  // 기능 : 연결 조회 버전만 알리고 청구서 저장소는 건드리지 않는다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 요청 계정·workspace·권한이 현재 실행 범위와 같은지 확인한다.
  function assertScope(scope: PreviewScope, writing = false) { const current = runtime.getSnapshot(); if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Payment scope changed", "AbortError"); if (state.scenario === "denied" || invitationAccess(current)) throw new PreviewError("denied", "Payment methods are unavailable in this access scenario."); if (writing && current.session.role !== "owner") throw new Error("Only the workspace owner can change payment methods in this preview."); }
  // 기능 : 지연 후 취소·문맥·장애 세대 변경을 재검증한다.
  async function wait(scope: PreviewScope, signal: AbortSignal, writing = false) { assertScope(scope, writing); const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 180, signal); signal.throwIfAborted(); assertScope(scope, writing); if (generation !== expected) throw new DOMException("Payment request replaced", "AbortError"); }
  // 기능 : 지정 실패는 쓰기 전에 한 번만 발생하여 같은 의도의 재시도를 허용한다.
  function fail(scenario: PaymentScenario, message: string) { if (state.scenario === scenario && !failed) { failed = true; throw new Error(message); } }
  // 기능 : 동일 시도 ID라도 현재 scope와 활성 시도가 아니면 완료시키지 않는다.
  function attempt(scope: PreviewScope, id: string) { assertScope(scope, true); const value = attempts.get(id); if (!value || value.actorId !== scope.actorId || value.workspaceId !== scope.workspaceId || active.get(scope.workspaceId) !== id) throw new DOMException("Payment attempt replaced", "AbortError"); return value; }
  // 기능 : 저장된 연결만 복사하여 반환하고 진행 중 인증과 분리한다.
  async function read(scope: PreviewScope, signal: AbortSignal) { await wait(scope, signal); fail("read-error", "Unable to load payment methods. Please try again."); return structuredClone(connections.get(scope.workspaceId) ?? null); }
  // 기능 : 처음 선택한 가상 계정과 의도를 고정하고 같은 시작 클릭은 하나의 시도로 유지한다.
  async function begin(scope: PreviewScope, id: string, accountId: MockStripeAccount, signal: AbortSignal) {
    assertScope(scope, true); if (!["stripe-demo-a", "stripe-demo-b"].includes(accountId)) throw new Error("Choose a provided fictional Stripe account.");
    const existing = attempts.get(id); if (existing && (existing.accountId !== accountId || existing.workspaceId !== scope.workspaceId || existing.actorId !== scope.actorId)) throw new Error("The original connection target must be retained for retry.");
    if (!existing) { attempts.set(id, { id, workspaceId: scope.workspaceId, actorId: scope.actorId, accountId, stage: "bonsai", expiresAt: now() + (state.scenario === "expired" ? -1 : 600_000), resendAt: now() + 60_000 }); active.set(scope.workspaceId, id); }
    await wait(scope, signal, true); const value = attempt(scope, id); fail("connect-error", "Unable to start the local connection. The original demo account is preserved. Please try again."); return { ...value };
  }
  // 기능 : 명시한 가상 코드만 확인하고 실제 OTP를 저장하거나 외부로 보내지 않는다.
  async function verify(scope: PreviewScope, id: string, stage: "bonsai" | "stripe", code: string, signal: AbortSignal) {
    if (code !== (stage === "bonsai" ? "123456" : "654321")) throw new Error("Select the provided demo code. No real verification code is accepted.");
    await wait(scope, signal, true); const value = attempt(scope, id); const target = stage === "bonsai" ? "stripe" : "returning";
    if (value.stage === target) return { ...value }; if (value.stage !== stage) throw new Error("This verification step is no longer active."); if (now() >= value.expiresAt) throw new Error("The demo code expired. Restart or renew the local code.");
    value.stage = target; value.expiresAt = now() + 600_000; return { ...value };
  }
  // 기능 : 화면에 수록된 재전송 타이머를 가상 갱신으로 처리하며 이메일을 보내지 않는다.
  async function resend(scope: PreviewScope, id: string, signal: AbortSignal) { await wait(scope, signal, true); const value = attempt(scope, id); if (value.stage !== "bonsai") throw new Error("Restart the local connection to renew this step."); if (now() < value.resendAt && now() < value.expiresAt) throw new Error("Wait before renewing the demo code."); value.expiresAt = now() + 600_000; value.resendAt = now() + 60_000; return { ...value }; }
  // 기능 : 확인된 로컬 반환 단계만 한 번 저장하며 재연결에서도 공급자 연결 ID를 보존한다.
  async function complete(scope: PreviewScope, id: string, signal: AbortSignal) {
    await wait(scope, signal, true); const value = attempt(scope, id); const key = `${scope.workspaceId}:${scope.actorId}:connect:${id}`; const replay = receipts.get(key); if (replay) return { ...replay };
    if (value.stage !== "returning") throw new Error("Complete both local verification steps first."); fail("callback-error", "The local return failed. Retry this connection; the original demo account is preserved.");
    const previous = connections.get(scope.workspaceId); const row: PaymentConnection = { id: previous?.id ?? `${scope.workspaceId}:stripe-connection`, workspaceId: scope.workspaceId, provider: "stripe", accountId: value.accountId, email: value.accountId === "stripe-demo-a" ? "stripe-a@example.test" : "stripe-b@example.test", cardPayments: previous?.cardPayments ?? true, revision: (previous?.revision ?? -1) + 1, connectedAt: now() };
    connections.set(scope.workspaceId, row); receipts.set(key, row); value.stage = "complete"; publish(); return { ...row };
  }
  // 기능 : 닫힌 시도의 늦은 인증·콜백만 무효화하고 저장된 연결은 유지한다.
  function cancel(scope: PreviewScope, id: string) { const value = attempts.get(id); if (value?.actorId === scope.actorId && value.workspaceId === scope.workspaceId) { attempts.delete(id); if (active.get(scope.workspaceId) === id) active.delete(scope.workspaceId); } }
  // 기능 : 카드 허용만 명시적으로 저장하고 연결 ID·계정·청구서와 구독을 보존한다.
  async function toggle(scope: PreviewScope, id: string, revision: number, enabled: boolean, intent: string, signal: AbortSignal) {
    await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:toggle:${intent}`; const replay = receipts.get(key); if (replay) return { ...replay };
    const current = connections.get(scope.workspaceId); if (!current || current.id !== id || current.revision !== revision) throw new Error("The payment connection changed. Reopen payment methods before trying again."); if (typeof enabled !== "boolean") throw new Error("Choose On or Off.");
    fail("toggle-error", "Unable to update card payments. The saved setting is unchanged. Please try again."); const row = { ...current, cardPayments: enabled, revision: current.revision + 1 }; connections.set(scope.workspaceId, row); receipts.set(key, row); publish(); return { ...row };
  }
  // 기능 : 장애 변경은 초안을 무효화하고 저장 연결·카드 상태는 그대로 둔다.
  function setScenario(scenario: PaymentScenario) { generation++; failed = false; active.clear(); attempts.clear(); state = { ...state, contextRevision: generation, scenario }; publish(); }
  // 기능 : 일반 workspace 이동은 저장값을 유지하고 Reset만 저장 연결을 지운다.
  function onScope() { const next = runtime.getSnapshot(); generation++; failed = false; active.clear(); attempts.clear(); if (next.resetGeneration !== previous.resetGeneration) { connections.clear(); receipts.clear(); } previous = next; state = { ...state, contextRevision: generation, scenario: "normal" }; publish(); }
  // 기능 : 앱 수명에 실행 문맥 구독을 연결한다.
  function connect() { previous = runtime.getSnapshot(); return runtime.subscribe(onScope); }
  // 기능 : 안정된 외부 구독 snapshot을 반환한다.
  function getSnapshot() { return state; }
  // 기능 : 연결 변경 구독과 해제를 제공한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function unsubscribe() { listeners.delete(listener); }; }
  return { connect, getSnapshot, subscribe, setScenario, now, read, begin, verify, resend, complete, cancel, toggle };
}
