import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useSubscriptionStore } from "../data/subscription-context";
import type { CancellationIntent, CancellationReason, FeedbackIntent, ScheduledCancellation } from "../model/cancellation";
import type { SubscriptionRead } from "../model/subscription";

export type CancellationStep = "closed" | "impact" | "offer" | "reason" | "saving" | "reloading" | "reload-error" | "feedback" | "feedback-saving" | "feedback-reloading" | "feedback-reload-error" | "thanks";
// 기능 : 예약·응답의 초안/확정/재조회 경계를 분리하고 화면 이탈 시 진행 중 의도만 폐기한다.
export function useCancellation(read: SubscriptionRead | undefined, acceptRead: (value: SubscriptionRead) => void, refresh: () => void) {
  const { store } = useSubscriptionStore(), { state: preview } = usePreviewEnvironment();
  const scope: PreviewScope = { actorId: preview.session!.id, workspaceId: preview.workspaceId!, revision: preview.revision };
  const [step, setStep] = useState<CancellationStep>("closed"), [reason, setReason] = useState<CancellationReason | "">(""), [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null), [notice, setNotice] = useState<string | null>(null);
  const request = useRef<CancellationIntent | FeedbackIntent | null>(null), operation = useRef<AbortController | null>(null);
  const committed = useRef<string | null>(null), target = useRef<string | null>(null), cancellation = useRef<ScheduledCancellation | null>(null);
  // 기능 : 언마운트·문맥 교체 때 늦은 완료와 미저장 요청을 폐기하되 저장 결과는 지우지 않는다.
  useEffect(function cancellationLifetime() { return function dispose() { operation.current?.abort(); if (request.current) store.abandonCancellationRequest(request.current.scope, request.current.id); }; }, [store]);
  // 기능 : 새로운 입력 의도에서만 이전 요청·오류·안내를 폐기한다.
  function invalidate() { operation.current?.abort(); operation.current = null; if (request.current) store.abandonCancellationRequest(request.current.scope, request.current.id); request.current = null; committed.current = null; setError(null); setNotice(null); }
  // 기능 : 조회된 같은 구독을 대상으로 영향 안내를 열며 아직 저장 명령은 만들지 않는다.
  function open() { if (step !== "closed" || !read?.subscription || read.cancellation) return; invalidate(); target.current = read.subscription.id; cancellation.current = null; setReason(""); setAnswer(""); setStep("impact"); }
  // 기능 : 재진입은 저장된 예약/응답을 표시하며 미응답 초안을 복원하지 않는다.
  function openFeedback() { if (step !== "closed" || !read?.cancellation) return; invalidate(); target.current = read.cancellation.subscriptionId; cancellation.current = read.cancellation; setAnswer(read.feedback?.answer ?? ""); setStep(read.feedback ? "thanks" : "feedback"); }
  // 기능 : 닫기는 입력과 조합 수명을 끝내고 이미 확정한 결과의 재조회만 이어간다.
  function close() { const saved = committed.current, savedNotice = notice; invalidate(); setReason(""); setAnswer(""); target.current = null; cancellation.current = null; setStep("closed"); setNotice(savedNotice); if (saved) refresh(); }
  // 기능 : 같은 사유 선택은 재시도 의도를 유지하며 다른 사유는 새로운 요청으로 구분한다.
  function selectReason(value: CancellationReason) { if (value === reason || operation.current || committed.current) return; invalidate(); setReason(value); }
  // 기능 : 응답 변경은 이전 응답 요청만 폐기하고 예약 기록을 유지한다.
  function editAnswer(value: string) { if (value === answer || operation.current || committed.current) return; invalidate(); setAnswer(value); }
  // 기능 : 저장 전 단계 왕복은 선택과 최초 실패 요청을 유지한다.
  function move(value: "impact" | "offer" | "reason") { if (operation.current || committed.current) return; setStep(value); }
  // 기능 : 최초 대상/사유로 예약을 확정하고 같은 저장 ID 재조회 후에만 설문으로 이동한다.
  async function schedule() {
    if (operation.current || !target.current || !reason) return;
    const controller = new AbortController(); operation.current = controller; setError(null); setNotice(null);
    try {
      // 1. 실패 재시도는 기존 의도를 사용하고 저장 후에는 저장 명령을 반복하지 않는다.
      if (!request.current) request.current = store.beginCancellation(scope, target.current, reason);
      const pending = request.current;
      setStep(committed.current ? "reloading" : "saving");
      if (!committed.current) { const saved = await store.commitCancellation(pending.scope, pending.id, controller.signal); controller.signal.throwIfAborted(); committed.current = saved.id; }
      // 2. 예약 ID와 최초 구독/요청 관계를 재조회한 뒤 성공 화면을 연다.
      setStep("reloading"); const result = await store.read(pending.scope, controller.signal); controller.signal.throwIfAborted();
      if (result.subscription?.id !== target.current || result.cancellation?.id !== committed.current || result.cancellation.requestId !== pending.id) throw new Error("Saved cancellation could not be verified. Retry loading.");
      cancellation.current = result.cancellation; acceptRead(result); setNotice(result.cancellation.id); request.current = null; committed.current = null; setStep("feedback");
    } catch (cause) { if (!controller.signal.aborted) { setError((cause as Error).message); setStep(committed.current ? "reload-error" : "reason"); } }
    finally { if (operation.current === controller) operation.current = null; }
  }
  // 기능 : 설문은 별도 요청으로 저장·재조회하며 어떤 오류도 해지 예약을 되돌리지 않는다.
  async function submitFeedback() {
    if (operation.current || !cancellation.current) return;
    const controller = new AbortController(); operation.current = controller; setError(null);
    try {
      if (!request.current) request.current = store.beginFeedback(scope, cancellation.current.id, answer);
      const pending = request.current;
      setStep(committed.current ? "feedback-reloading" : "feedback-saving");
      if (!committed.current) { const saved = await store.commitFeedback(pending.scope, pending.id, controller.signal); controller.signal.throwIfAborted(); committed.current = saved.id; }
      setStep("feedback-reloading"); const result = await store.read(pending.scope, controller.signal); controller.signal.throwIfAborted();
      if (result.feedback?.id !== committed.current || result.feedback.requestId !== pending.id || result.feedback.cancellationId !== cancellation.current.id || result.cancellation?.id !== cancellation.current.id) throw new Error("Saved feedback could not be verified. Retry loading.");
      acceptRead(result); request.current = null; committed.current = null; setNotice(result.cancellation.id); setStep("thanks");
    } catch (cause) { if (!controller.signal.aborted) { setError((cause as Error).message); setStep(committed.current ? "feedback-reload-error" : "feedback"); } }
    finally { if (operation.current === controller) operation.current = null; }
  }
  return { step, reason, answer, error, notice, setNotice, request: request.current, cancellation: cancellation.current, open, openFeedback, close, selectReason, editAnswer, move, schedule, submitFeedback };
}
