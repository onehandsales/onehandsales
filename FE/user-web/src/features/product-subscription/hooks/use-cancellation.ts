import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useSubscriptionStore } from "../data/subscription-context";
import type { useSubscription } from "./use-subscription";
import type { CancellationIntent, CancellationReason, FeedbackIntent, ScheduledCancellation } from "../model/cancellation";
import type { SubscriptionRead } from "../model/subscription";

export type CancellationStep = "closed" | "impact" | "offer" | "reason" | "saving" | "reloading" | "reload-error" | "feedback" | "feedback-saving" | "feedback-reloading" | "feedback-reload-error" | "thanks";
type View = { step: CancellationStep; reason: CancellationReason | ""; answer: string; error: string | null; notice: string | null; epoch: number };
type Access = Pick<ReturnType<typeof useSubscription>, "entry" | "isReady" | "canWrite" | "query" | "retry">;
// 기능 : 실제 방문·최신 초안·첫 의도·확정 결과를 분리하여 예약과 독립 응답을 저장·재조회한다.
export function useCancellation(read: SubscriptionRead | undefined, acceptRead: (value: SubscriptionRead) => void, refresh: () => void, access: Access) {
  const { store } = useSubscriptionStore(), { state: preview } = usePreviewEnvironment(), { entry } = access;
  const scope: PreviewScope = { actorId: preview.session!.id, workspaceId: preview.workspaceId!, revision: preview.revision };
  const [view, render] = useState<View>({ step: "closed", reason: "", answer: "", error: null, notice: null, epoch: 0 });
  const latest = useRef(view), visit = useRef(entry.key);
  const request = useRef<CancellationIntent | FeedbackIntent | null>(null), operation = useRef<AbortController | null>(null);
  const committed = useRef<string | null>(null), target = useRef<string | null>(null), cancellation = useRef<ScheduledCancellation | null>(null);
  // 기능 : 연속 입력은 즉시 반영하고 단계 전환은 이전 단계 제어를 무효화한다.
  function update(value: Partial<View>) { const next = { ...latest.current, ...value }; if (next.step !== latest.current.step) next.epoch++; latest.current = next; render(next); }
  // 기능 : 현재 방문의 현재 단계가 소유한 이벤트만 허용한다.
  function isCurrent() { return entry.isCurrent() && view.epoch === latest.current.epoch; }
  // 기능 : 현재 조회와 쓰기 권한·동기 잠금이 허용한 단계만 편집한다.
  function editable(...steps: CancellationStep[]) { return isCurrent() && access.canWrite() && !operation.current && !committed.current && steps.includes(latest.current.step); }
  // 기능 : 실제 이력/범위 변경 직후 미확정 의도와 요청을 취소하고 저장 기록은 보존한다.
  useEffect(function cancellationLifetime() {
    if (visit.current !== entry.key) {
      visit.current = entry.key; operation.current = null; request.current = null; committed.current = null; target.current = null; cancellation.current = null;
      const fresh: View = { step: "closed", reason: "", answer: "", error: null, notice: null, epoch: latest.current.epoch + 1 }; latest.current = fresh; render(fresh);
    }
    // 기능 : React 정리보다 앞선 방문 신호에서도 진행 중 저장을 차단한다.
    function dispose() { operation.current?.abort(); if (request.current) store.abandonCancellationRequest(request.current.scope, request.current.id); }
    const signal = entry.signal(); signal.addEventListener("abort", dispose);
    return function cleanup() { signal.removeEventListener("abort", dispose); dispose(); };
  }, [store, entry]);
  // 기능 : 실제 새 의도에서만 이전 요청·오류·안내를 폐기한다.
  function invalidate() { operation.current?.abort(); operation.current = null; if (request.current) store.abandonCancellationRequest(request.current.scope, request.current.id); request.current = null; committed.current = null; update({ error: null, notice: null }); }
  // 기능 : 현재 조회된 미예약 구독에서만 영향 안내를 열고 중복 진입을 거부한다.
  function open() { if (!editable("closed") || !read?.subscription || read.cancellation) return false; invalidate(); target.current = read.subscription.id; cancellation.current = null; update({ reason: "", answer: "", step: "impact" }); return true; }
  // 기능 : 현재 저장 예약/응답으로 재진입하고 미저장 답변은 복원하지 않는다.
  function openFeedback() { if (!editable("closed") || !read?.cancellation) return false; invalidate(); target.current = read.cancellation.subscriptionId; cancellation.current = read.cancellation; update({ answer: read.feedback?.answer ?? "", step: read.feedback ? "thanks" : "feedback" }); return true; }
  // 기능 : 현재 모달만 닫고 이미 확정한 결과는 저장 명령 없이 재조회한다.
  function close() { if (!isCurrent() || latest.current.step === "closed") return; const saved = committed.current, savedNotice = latest.current.notice; invalidate(); target.current = null; cancellation.current = null; update({ reason: "", answer: "", step: "closed", notice: savedNotice }); if (saved) refresh(); }
  // 기능 : 같은 사유는 실패 의도를 보존하고 다른 사유만 새 의도로 만든다.
  function selectReason(value: CancellationReason) { if (!editable("reason") || value === latest.current.reason) return; invalidate(); update({ reason: value }); }
  // 기능 : 최신 응답 변경은 이전 응답 요청만 폐기하며 예약을 보존한다.
  function editAnswer(value: string) { if (!editable("feedback") || value === latest.current.answer) return; invalidate(); update({ answer: value }); }
  // 기능 : 허용된 단계 왕복은 사유와 최초 실패 요청을 유지한다.
  function move(value: "impact" | "offer" | "reason") { if (!editable("impact", "offer", "reason")) return; const from = latest.current.step; if ((from === "impact" && value === "offer") || (from === "offer" && (value === "impact" || value === "reason")) || (from === "reason" && value === "offer")) update({ step: value }); }
  // 기능 : 현재 방문의 같은 요청 완료만 결과나 오류를 반영한다.
  function active(controller: AbortController) { return entry.isCurrent() && !controller.signal.aborted && operation.current === controller; }
  // 기능 : 첫 대상/사유를 한 번 저장하고 확정 후에는 같은 예약 ID 조회만 재시도한다.
  async function schedule() {
    if (!isCurrent() || !["reason", "reload-error"].includes(latest.current.step) || operation.current || !target.current || !latest.current.reason || (!committed.current && !access.canWrite())) return;
    const controller = new AbortController(); operation.current = controller; update({ error: null, notice: null });
    const signal = AbortSignal.any([controller.signal, entry.signal()]);
    try {
      if (!request.current) request.current = store.beginCancellation(scope, target.current, latest.current.reason);
      const pending = request.current, subscriptionId = target.current;
      update({ step: committed.current ? "reloading" : "saving" });
      if (!committed.current) { const saved = await store.commitCancellation(pending.scope, pending.id, signal); if (!active(controller)) return; committed.current = saved.id; }
      update({ step: "reloading" }); const result = await store.read(pending.scope, signal); if (!active(controller)) return;
      if (result.subscription?.id !== subscriptionId || result.cancellation?.subscriptionId !== subscriptionId || result.cancellation.id !== committed.current || result.cancellation.requestId !== pending.id) throw new Error("Saved cancellation could not be verified. Retry loading.");
      cancellation.current = result.cancellation; acceptRead(result); request.current = null; committed.current = null; update({ notice: result.cancellation.id, step: "feedback" });
    } catch (cause) { if (active(controller)) update({ error: (cause as Error).message, step: committed.current ? "reload-error" : "reason" }); }
    finally { if (operation.current === controller) operation.current = null; }
  }
  // 기능 : 첫 전체 답변을 별도 저장하고 같은 응답 관계를 재조회하며 예약을 되돌리지 않는다.
  async function submitFeedback() {
    if (!isCurrent() || !["feedback", "feedback-reload-error"].includes(latest.current.step) || operation.current || !cancellation.current || (!committed.current && !access.canWrite())) return;
    const controller = new AbortController(); operation.current = controller; update({ error: null });
    const signal = AbortSignal.any([controller.signal, entry.signal()]);
    try {
      if (!request.current) request.current = store.beginFeedback(scope, cancellation.current.id, latest.current.answer);
      const pending = request.current, savedCancellation = cancellation.current;
      update({ step: committed.current ? "feedback-reloading" : "feedback-saving" });
      if (!committed.current) { const saved = await store.commitFeedback(pending.scope, pending.id, signal); if (!active(controller)) return; committed.current = saved.id; }
      update({ step: "feedback-reloading" }); const result = await store.read(pending.scope, signal); if (!active(controller)) return;
      if (result.subscription?.id !== savedCancellation.subscriptionId || result.feedback?.subscriptionId !== savedCancellation.subscriptionId || result.feedback.id !== committed.current || result.feedback.requestId !== pending.id || result.feedback.cancellationId !== savedCancellation.id || result.cancellation?.id !== savedCancellation.id) throw new Error("Saved feedback could not be verified. Retry loading.");
      acceptRead(result); request.current = null; committed.current = null; update({ answer: result.feedback.answer, notice: result.cancellation.id, step: "thanks" });
    } catch (cause) { if (active(controller)) update({ error: (cause as Error).message, step: committed.current ? "feedback-reload-error" : "feedback" }); }
    finally { if (operation.current === controller) operation.current = null; }
  }
  // 기능 : 현재 방문에서 표시한 예약 안내만 닫고 이전 안내 콜백은 거부한다.
  function setNotice(value: null) { if (isCurrent() && view.notice === latest.current.notice) update({ notice: value }); }
  return { ...view, entry, isCurrent, isReady: access.isReady, canWrite: access.canWrite, query: access.query, retry: access.retry, setNotice, request: request.current, cancellation: cancellation.current, open, openFeedback, close, selectReason, editAnswer, move, schedule, submitFeedback };
}
