import { createCancellationCommands } from "./create-cancellation-commands";
import { invitationAccess, type PreviewRuntime, type PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import { paymentFixtureError, subscriptionClock, subscriptionPeriod, subscriptionQuote, type ProductSubscription, type SubscriptionIntent, type SubscriptionReceipt, type SubscriptionScenario, type SubscriptionStore } from "../model/subscription";

// 기능 : 제품 구독·영수증만 원자 저장하고 결제·권한·다른 도메인 저장소에는 쓰지 않는다.
export function createSubscriptionStore(runtime: PreviewRuntime, now: () => string = () => subscriptionClock): SubscriptionStore {
  const records = new Map<string, ProductSubscription>(), receipts = new Map<string, SubscriptionReceipt>();
  const requests = new Map<string, { intent: SubscriptionIntent; generation: number; verified: boolean; cancelled: boolean; verificationFailed: boolean; saveFailed: boolean; result?: ProductSubscription }>();
  const listeners = new Set<() => void>(); let generation = 0, sequence = 0, readFailed = false, postReadFailure = false, reset = runtime.getSnapshot().resetGeneration;
  let state = { version: 0, contextRevision: 0, scenario: "normal" as SubscriptionScenario };
  const cancellation = createCancellationCommands({ guard, generation: () => generation, scenario: () => state.scenario, subscription: workspace => records.get(workspace), delay, now, publish, failNextRead });
  // 기능 : 예약 또는 응답 저장 이후 최초 재조회 실패만 별도로 주입한다.
  function failNextRead() { postReadFailure = true; }
  // 기능 : 현재 구독 상태 참조의 변경을 알린다.
  function publish() { state = { ...state, version: state.version + 1, contextRevision: generation }; listeners.forEach(listener => listener()); }
  // 기능 : actor·workspace·현재 접근 차수를 재검증하고 일반 멤버 조회와 소유자 쓰기를 나눈다.
  function guard(scope: PreviewScope, expected: number, write = false) {
    const current = runtime.getSnapshot();
    if (!current.session || current.session.id !== scope.actorId || current.workspaceId !== scope.workspaceId || current.revision !== scope.revision || generation !== expected) throw new DOMException("Subscription context changed", "AbortError");
    if (invitationAccess(current) || current.scenario === "denied" || state.scenario === "denied" || (write && current.session.role !== "owner")) throw new Error("This account cannot access or change this workspace subscription.");
  }
  // 기능 : 요청을 최초 문맥과 결합하고 취소·새 문맥의 재사용을 거부한다.
  function request(scope: PreviewScope, id: string) {
    const item = requests.get(id); guard(scope, generation, true);
    if (!item || item.cancelled || item.generation !== generation || item.intent.scope.actorId !== scope.actorId || item.intent.scope.workspaceId !== scope.workspaceId || item.intent.scope.revision !== scope.revision) throw new Error("This request is no longer available. Start a new selection.");
    return item;
  }
  // 기능 : 메모리 처리 지연을 취소 신호와 연결한다.
  function delay(signal: AbortSignal) { return abortableDelay(state.scenario === "slow" || runtime.getSnapshot().scenario === "slow" ? 1000 : 140, signal); }
  // 기능 : 저장된 구독과 연결 영수증을 복사하여 조회하며 조회 실패와 빈 상태를 나눈다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    const expected = generation; guard(scope, expected); await delay(signal); signal.throwIfAborted(); guard(scope, expected);
    if (postReadFailure) { postReadFailure = false; throw new Error("Subscription data was saved, but reloading failed. Retry the saved result; do not submit again."); }
    if (!readFailed && (state.scenario === "read-error" || runtime.getSnapshot().scenario === "read-error")) { readFailed = true; throw new Error("Unable to load the subscription. Retry this workspace."); }
    return structuredClone({ ...cancellation.project(scope.workspaceId), subscription: records.get(scope.workspaceId) ?? null, receipts: [...receipts.values()].filter(item => item.workspaceId === scope.workspaceId) });
  }
  // 기능 : 가상 입력 검증 뒤 카드 입력을 제외한 가격·대상 snapshot만 최초 요청에 고정한다.
  function begin(scope: PreviewScope, cycle: Parameters<SubscriptionStore["begin"]>[1], fixture: Parameters<SubscriptionStore["begin"]>[2]) {
    guard(scope, generation, true); const error = paymentFixtureError(fixture); if (error) throw new Error(error);
    if (records.has(scope.workspaceId)) throw new Error("This workspace already has a mock subscription. Plan changes are outside this flow.");
    const intent: SubscriptionIntent = { ...subscriptionQuote(cycle), id: `product-attempt-${++sequence}`, scope: { ...scope } };
    requests.set(intent.id, { intent: structuredClone(intent), generation, verified: false, cancelled: false, verificationFailed: false, saveFailed: false }); return intent;
  }
  // 기능 : 추가 확인의 로컬 상태만 확정하며 외부 인증이나 결제를 수행하지 않는다.
  async function verify(scope: PreviewScope, id: string, signal: AbortSignal) {
    const item = request(scope, id); await delay(signal); signal.throwIfAborted(); request(scope, id);
    if (!item.verificationFailed && state.scenario === "verification-error") { item.verificationFailed = true; throw new Error("Local verification failed. Retry this same request."); }
    item.verified = true;
  }
  // 기능 : 확인된 요청을 한 번만 저장하고 동일 완료 재시도에는 같은 구독·영수증을 반환한다.
  async function commit(scope: PreviewScope, id: string, signal: AbortSignal) {
    // 1. 최초 확인 요청과 현재 권한을 검증하고 지연 뒤에도 취소·문맥 변경을 재검증한다.
    const item = request(scope, id); if (!item.verified) throw new Error("Complete the local confirmation first.");
    await delay(signal); signal.throwIfAborted(); request(scope, id);
    // 2. 같은 완료 요청은 저장 결과를 재사용하며 경쟁 요청과 최초 저장 실패는 분리한다.
    if (item.result) return structuredClone(item.result);
    if (records.has(scope.workspaceId)) throw new Error("Another request already saved this workspace subscription. Reload the saved result.");
    if (!item.saveFailed && (state.scenario === "save-error" || runtime.getSnapshot().scenario === "write-error")) { item.saveFailed = true; throw new Error("Unable to save this mock subscription. Retry preserves the original request and amount."); }
    const createdAt = now(), period = subscriptionPeriod(createdAt, item.intent.cycle);
    const { scope: target, id: requestId, ...quote } = item.intent;
    const saved: ProductSubscription = { ...quote, ...period, id: `product-subscription-${++sequence}`, requestId, actorId: target.actorId, workspaceId: target.workspaceId, createdAt, status: "mock-active" };
    const receipt: SubscriptionReceipt = { ...period, id: `product-receipt-${++sequence}`, subscriptionId: saved.id, requestId, workspaceId: target.workspaceId, createdAt, totalMinor: quote.totalMinor, currency: quote.currency, status: "mock-recorded" };
    // 3. 구독·영수증을 하나의 메모리 변경으로 확정한 뒤 조회자에게 알린다.
    records.set(target.workspaceId, saved); receipts.set(receipt.id, receipt); item.result = saved;
    if (state.scenario === "after-save-read-error") postReadFailure = true;
    publish(); return structuredClone(saved);
  }
  // 기능 : 저장 전 의도를 폐기하며 이미 저장된 구독·영수증은 되돌리지 않는다.
  function cancel(scope: PreviewScope, id: string) { const item = requests.get(id); if (item?.intent.scope.actorId === scope.actorId && item.intent.scope.workspaceId === scope.workspaceId && !item.result) item.cancelled = true; }
  // 기능 : 시나리오 전환으로 진행 중 요청을 무효화하고 저장 결과는 보존한다.
  function setScenario(scenario: SubscriptionScenario) { if (scenario === state.scenario) return; generation++; readFailed = false; postReadFailure = false; state = { ...state, scenario }; publish(); }
  // 기능 : 세션 변경은 오래된 의도만 폐기하고 Reset만 제품 구독 메모리를 초기화한다.
  function changed() { generation++; readFailed = false; postReadFailure = false; const current = runtime.getSnapshot(); if (current.resetGeneration !== reset) { records.clear(); receipts.clear(); requests.clear(); cancellation.reset(); reset = current.resetGeneration; } state = { ...state, scenario: "normal" }; publish(); }
  // 기능 : 앱 실행 문맥 구독을 연결한다.
  function connect() { return runtime.subscribe(changed); }
  // 기능 : React 상태 구독을 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
  // 기능 : 안정된 외부 상태 참조를 반환한다.
  function getSnapshot() { return state; }
  return { connect, subscribe, getSnapshot, setScenario, read, begin, verify, commit, cancel, beginCancellation: cancellation.beginCancellation, commitCancellation: cancellation.commitCancellation, beginFeedback: cancellation.beginFeedback, commitFeedback: cancellation.commitFeedback, abandonCancellationRequest: cancellation.abandonCancellationRequest };
}
