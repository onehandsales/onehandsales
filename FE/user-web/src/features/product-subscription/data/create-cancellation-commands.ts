import type { PreviewScope } from "@/features/preview";
import { cancellationReasons, feedbackError, type CancellationCommands, type CancellationFeedback, type CancellationIntent, type CancellationRead, type FeedbackIntent, type ScheduledCancellation } from "../model/cancellation";
import type { ProductSubscription, SubscriptionScenario } from "../model/subscription";

type Dependencies = {
  guard: (scope: PreviewScope, generation: number, write?: boolean) => void;
  generation: () => number; scenario: () => SubscriptionScenario;
  subscription: (workspace: string) => ProductSubscription | undefined;
  delay: (signal: AbortSignal) => Promise<void>; now: () => string;
  publish: () => void; failNextRead: () => void;
};
type Attempt<T, R> = { intent: T; generation: number; failed: boolean; result?: R };
// 기능 : 해지 예약과 후속 응답을 독립 저장하고 기존 구독·영수증 및 업무 저장소를 변경하지 않는다.
export function createCancellationCommands(deps: Dependencies): CancellationCommands & { project: (workspace: string) => CancellationRead; reset: () => void } {
  const scheduled = new Map<string, ScheduledCancellation>(), feedback = new Map<string, CancellationFeedback>();
  const cancelAttempts = new Map<string, Attempt<CancellationIntent, ScheduledCancellation>>(), feedbackAttempts = new Map<string, Attempt<FeedbackIntent, CancellationFeedback>>();
  let sequence = 0;
  // 기능 : 저장 대상과 현재 접근 차수·사용자·작업공간을 실행 전후에 재검증한다.
  function attempt<T extends { scope: PreviewScope }, R>(map: Map<string, Attempt<T, R>>, scope: PreviewScope, id: string) {
    const item = map.get(id); deps.guard(scope, deps.generation(), true);
    if (!item || item.generation !== deps.generation() || item.intent.scope.actorId !== scope.actorId || item.intent.scope.workspaceId !== scope.workspaceId || item.intent.scope.revision !== scope.revision) throw new Error("This request is no longer available. Reopen the cancellation flow.");
    return item;
  }
  // 기능 : 주입 시계를 검증하여 요청·응답 발생 시각만 기록한다.
  function instant() { const date = new Date(deps.now()); if (!Number.isFinite(date.getTime())) throw new Error("Invalid cancellation clock."); return date.toISOString(); }
  // 기능 : 최종 확정에 필요한 사유와 기존 구독 snapshot을 고정하며 같은 이름으로 대상을 추정하지 않는다.
  function beginCancellation(scope: PreviewScope, subscriptionId: string, reason: CancellationIntent["reason"]) {
    deps.guard(scope, deps.generation(), true);
    const saved = deps.subscription(scope.workspaceId);
    if (!saved || saved.id !== subscriptionId) throw new Error("The target subscription is unavailable. Reload this workspace.");
    if (scheduled.has(subscriptionId)) throw new Error("Cancellation is already scheduled. Reload the saved result.");
    if (!cancellationReasons.some(item => item.id === reason)) throw new Error("Choose a cancellation reason.");
    const intent: CancellationIntent = { id: `product-cancel-attempt-${++sequence}`, scope: { ...scope }, subscription: structuredClone(saved), reason };
    cancelAttempts.set(intent.id, { intent: structuredClone(intent), generation: deps.generation(), failed: false }); return intent;
  }
  // 기능 : 동일 요청을 한 번만 확정하고 기간 끝을 그대로 참조하는 별도 예약 기록을 생성한다.
  async function commitCancellation(scope: PreviewScope, id: string, signal: AbortSignal) {
    const item = attempt(cancelAttempts, scope, id); await deps.delay(signal); signal.throwIfAborted(); attempt(cancelAttempts, scope, id);
    if (item.result) return structuredClone(item.result);
    const saved = deps.subscription(scope.workspaceId), target = item.intent.subscription;
    if (!saved || saved.id !== target.id || JSON.stringify(saved) !== JSON.stringify(target)) throw new Error("The subscription changed. Reload before confirming cancellation.");
    if (scheduled.has(target.id)) throw new Error("Cancellation is already scheduled. Reload the saved result.");
    if (!item.failed && deps.scenario() === "cancel-error") { item.failed = true; throw new Error("Unable to schedule cancellation. Retry keeps the same request, reason and period."); }
    const result: ScheduledCancellation = { id: `product-cancellation-${++sequence}`, requestId: id, subscriptionId: target.id, workspaceId: scope.workspaceId, actorId: scope.actorId, reason: item.intent.reason, requestedAt: instant(), endsAt: target.periodEnd, status: "mock-scheduled", subscriptionSnapshot: structuredClone(target) };
    scheduled.set(target.id, result); item.result = result;
    if (deps.scenario() === "cancel-read-error") deps.failNextRead();
    deps.publish(); return structuredClone(result);
  }
  // 기능 : 이미 저장된 예약에만 응답 의도를 연결하고 답변 변경은 새 요청으로 구분한다.
  function beginFeedback(scope: PreviewScope, cancellationId: string, answer: string) {
    deps.guard(scope, deps.generation(), true);
    const saved = [...scheduled.values()].find(item => item.id === cancellationId && item.workspaceId === scope.workspaceId);
    if (!saved) throw new Error("The saved cancellation is unavailable.");
    if (feedback.has(cancellationId)) throw new Error("Feedback was already saved. Reload the saved response.");
    const error = feedbackError(answer); if (error) throw new Error(error);
    const intent: FeedbackIntent = { id: `product-feedback-attempt-${++sequence}`, scope: { ...scope }, cancellationId, subscriptionId: saved.subscriptionId, answer: answer.trim() };
    feedbackAttempts.set(intent.id, { intent: structuredClone(intent), generation: deps.generation(), failed: false }); return intent;
  }
  // 기능 : 응답만 원자 저장하며 실패·취소·중복 제출이 예약이나 영수증에 영향을 주지 않게 한다.
  async function commitFeedback(scope: PreviewScope, id: string, signal: AbortSignal) {
    const item = attempt(feedbackAttempts, scope, id); await deps.delay(signal); signal.throwIfAborted(); attempt(feedbackAttempts, scope, id);
    if (item.result) return structuredClone(item.result);
    if (feedback.has(item.intent.cancellationId)) throw new Error("Feedback was already saved. Reload the saved response.");
    if (!item.failed && deps.scenario() === "feedback-error") { item.failed = true; throw new Error("Unable to save feedback. Retry keeps your answer; cancellation remains scheduled."); }
    const result: CancellationFeedback = { id: `product-feedback-${++sequence}`, requestId: id, cancellationId: item.intent.cancellationId, subscriptionId: item.intent.subscriptionId, workspaceId: scope.workspaceId, actorId: scope.actorId, answer: item.intent.answer, createdAt: instant() };
    feedback.set(result.cancellationId, result); item.result = result;
    if (deps.scenario() === "feedback-read-error") deps.failNextRead();
    deps.publish(); return structuredClone(result);
  }
  // 기능 : 화면 종료 시 미확정 의도만 폐기하며 이미 저장한 예약·응답은 유지한다.
  function abandonCancellationRequest(scope: PreviewScope, id: string) {
    const item = cancelAttempts.get(id) ?? feedbackAttempts.get(id);
    if (item && !item.result && item.intent.scope.actorId === scope.actorId && item.intent.scope.workspaceId === scope.workspaceId && item.intent.scope.revision === scope.revision) { cancelAttempts.delete(id); feedbackAttempts.delete(id); }
  }
  // 기능 : 현재 작업공간의 기존 구독에 연결된 예약과 응답을 읽기 전용 복사본으로 투영한다.
  function project(workspace: string) { const sub = deps.subscription(workspace), cancellation = sub ? scheduled.get(sub.id) ?? null : null; return structuredClone({ cancellation, feedback: cancellation ? feedback.get(cancellation.id) ?? null : null }); }
  // 기능 : 명시적 Reset에서만 예약·응답·의도 메모리를 비운다.
  function reset() { scheduled.clear(); feedback.clear(); cancelAttempts.clear(); feedbackAttempts.clear(); }
  return { beginCancellation, commitCancellation, beginFeedback, commitFeedback, abandonCancellationRequest, project, reset };
}
