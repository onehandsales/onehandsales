import { useLocale } from "@/lib/i18n/use-locale";
import { subscriptionDate, subscriptionError } from "../model/subscription-copy";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CircleCheck } from "lucide-react";
import { useEffect,useRef,useState,type FormEvent,type KeyboardEvent } from "react";
import type { useCancellation } from "../hooks/use-cancellation";
import { useSubscriptionComposition } from "../hooks/use-subscription-composition";
import { cancellationReasons,feedbackError } from "../model/cancellation";
import { SubscriptionLookupStatus } from "./subscription-lookup-status";

const reasonCopy = {
  "missing-features": "reasonMissing", "no-work": "reasonNoWork", "hard-to-use": "reasonHard",
  "forgot-trial": "reasonForgot", "too-expensive": "reasonExpensive", "inactive-business": "reasonInactive",
} as const;
type Retention = "pause" | "redeem";

// 기능 : 관찰된 안내·유지 제안·사유·설문을 한 모달에서 전환하고 키보드·IME·초점을 보존한다.
export function CancellationDialog({ flow, periodEnd }: { flow: ReturnType<typeof useCancellation>; periodEnd?: string }) {
  const { locale, t } = useLocale();
  const root = useRef<HTMLDivElement>(null), boundaryTrigger = useRef<string | null>(null), boundaryEpoch = useRef(0), boundaryFocus = useRef(false);
  const [boundary, setBoundary] = useState<Retention | null>(null);
  const ticket = boundaryEpoch.current;
  // 기능 : 이전 단계·유지 안내·방문의 콜백이 현재 모달을 바꾸지 않게 한다.
  function isCurrent() { return flow.isCurrent() && ticket === boundaryEpoch.current; }
  const composition = useSubscriptionComposition(`${flow.entry.key}:${flow.epoch}:${ticket}`, isCurrent);
  const focusStage = `${flow.epoch}:${ticket}`, previousFocusStage = useRef(focusStage);
  const feedback = flow.step.startsWith("feedback") || flow.step === "thanks";
  const answerError = feedback && flow.error ? feedbackError(flow.answer) : null;
  const surveyLoading = flow.step === "reloading";
  const busy = (!flow.isReady() && !flow.step.endsWith("reload-error")) || ["saving", "reloading", "feedback-saving", "feedback-reloading"].includes(flow.step);
  const retryRead = flow.step === "reload-error" || flow.step === "feedback-reload-error";
  const title = t({ key: `subscription.${boundary ?? (feedback ? "feedback" : flow.step === "impact" ? "impact" : flow.step === "offer" ? "offer" : "reason")}` });
  const error = flow.error && subscriptionError(flow.error, t);
  // 기능 : 단계 변경으로 유실된 초점만 제목으로 복구하고 살아 있는 닫기/입력 초점은 유지한다.
  useEffect(function restoreStepFocus() {
    if (previousFocusStage.current === focusStage) return; previousFocusStage.current = focusStage;
    if (flow.isCurrent() && (document.activeElement === document.body || !document.activeElement?.isConnected)) root.current?.closest("dialog")?.querySelector<HTMLElement>("[data-dialog-heading]")?.focus();
  }, [focusStage, flow]);
  // 기능 : 실제 클릭한 유지 제안 버튼을 기록하고 현재 단계 안에서 실행 경계만 안내한다.
  function showBoundary(label: Retention, trigger: HTMLButtonElement) { if (!isCurrent() || !flow.canWrite() || busy || boundary) return; boundaryTrigger.current = trigger.dataset.retention ?? null; composition.clear(); boundaryEpoch.current++; setBoundary(label); }
  // 기능 : 경계 안내를 닫으면 기존 사유/단계와 실제 진입 초점을 복구한다.
  function hideBoundary() { if (!isCurrent() || !boundary) return; const active = document.activeElement; boundaryFocus.current = active === document.body || !!root.current?.closest("dialog")?.contains(active); composition.clear(); boundaryEpoch.current++; setBoundary(null); }
  // 기능 : 경계 화면이 원래 UI로 돌아온 뒤 연결된 진입 버튼에만 초점을 복구한다.
  useEffect(function restoreBoundaryFocus() { if (!boundary && boundaryTrigger.current) { const key = boundaryTrigger.current; boundaryTrigger.current = null; if (flow.isCurrent() && boundaryFocus.current) root.current?.querySelector<HTMLElement>(`[data-retention="${key}"]`)?.focus(); boundaryFocus.current = false; } }, [boundary, flow]);
  // 기능 : 조합 중 다음 단계 확정을 막는다.
  function continueOffer() { if (isCurrent() && !composition.blocked()) flow.move("offer"); }
  // 기능 : 유지 제안 이후 사유 단계로 이동하되 조합 입력 확정은 기다린다.
  function continueReason() { if (isCurrent() && !composition.blocked()) flow.move("reason"); }
  // 기능 : Back은 사유/요청을 보존하면서 이전 단계의 조합 잠금을 폐기한다.
  function backToOffer() { if (!isCurrent()) return; composition.clear(); flow.move("offer"); }
  // 기능 : 영향 안내로 복귀할 때 진행 단계의 조합 상태만 초기화한다.
  function backToImpact() { if (!isCurrent()) return; composition.clear(); flow.move("impact"); }
  // 기능 : 닫기/Escape는 조합 상태를 폐기하며 설문 닫기가 예약 취소로 이어지지 않는다.
  function close() { if (!isCurrent()) return; composition.clear(); if (boundary) hideBoundary(); else flow.close(); }
  // 기능 : 현재 조회 전 이전 제출과 조합 중 제출을 막고 유효한 실행의 설문 오류만 초점을 돌린다.
  function submit(event: FormEvent) {
    event.preventDefault(); if (!isCurrent() || (!flow.isReady() && !retryRead) || composition.blocked() || busy || boundary) return;
    if (feedback) { if (feedbackError(flow.answer)) root.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus(); void flow.submitFeedback(); }
    else void flow.schedule();
  }
  // 기능 : 설문은 줄바꿈을 보존하고 관찰된 Cmd/Ctrl+Enter만 키보드 제출로 연결한다.
  function feedbackKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); if (isCurrent() && !event.nativeEvent.isComposing && event.keyCode !== 229 && !composition.blocked() && !busy && !retryRead) event.currentTarget.form?.requestSubmit(); }
  }
  // 기능 : 조합 확정 Enter만 차단하고 일반 버튼 Enter·답변 줄바꿈은 유지한다.
  function guardKey(event: KeyboardEvent) { if (!isCurrent() || ((event.key === "Enter" || event.keyCode === 229) && (event.nativeEvent.isComposing || event.keyCode === 229 || composition.blocked()))) { event.preventDefault(); event.stopPropagation(); } }
  return <Dialog className="subscription-cancellation" title={title} onClose={close} canRestoreFocus={flow.entry.isCurrent}>
    <div ref={root} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDownCapture={guardKey} data-cancellation-step={flow.step}>
      <SubscriptionLookupStatus flow={flow}/>
      {boundary ? <div className="cancellation-boundary">
        <p>{t({ key: "subscription.unavailable" })}</p>
        <Button data-return-cancellation onClick={hideBoundary}>{t({ key: "subscription.backCancel" })}</Button>
      </div> : <>
        {flow.step === "impact" && <div className="cancellation-impact">
          <strong>{t({ key: "subscription.impactLead" })}</strong>
          <ul>{([1, 2, 3] as const).map(item => <li key={item}>{t({ key: `subscription.impact${item}` })}</li>)}</ul>
          <Button variant="quiet" data-retention="pause-impact" disabled={busy} onClick={event => showBoundary("pause", event.currentTarget)}>{t({ key: "subscription.pause" })}</Button>
          <div className="subscription-actions">
            <Button data-keep-subscription onClick={close}>{t({ key: "subscription.keep" })}</Button>
            <Button variant="secondary" data-continue-cancel disabled={busy} onClick={continueOffer}>{t({ key: "subscription.continueCancel" })}</Button>
          </div>
        </div>}
        {flow.step === "offer" && <div className="cancellation-offer">
          <p>{t({ key: "subscription.offerDetail" })}</p>
          <div className="subscription-actions">
            <Button data-retention="redeem" disabled={busy} onClick={event => showBoundary("redeem", event.currentTarget)}>{t({ key: "subscription.redeem" })}</Button>
            <Button variant="secondary" data-continue-reason disabled={busy} onClick={continueReason}>{t({ key: "subscription.continueReason" })}</Button>
            <Button variant="quiet" className="cancellation-back" disabled={busy} onClick={backToImpact}>{t({ key: "subscription.back" })}</Button>
          </div>
        </div>}
        {["reason", "saving", "reload-error"].includes(flow.step) && <form data-cancel-request={flow.request && "reason" in flow.request ? flow.request.id : undefined} data-feedback-request={flow.request && "answer" in flow.request ? flow.request.id : undefined} onSubmit={submit}>
          <fieldset className="cancellation-reasons" disabled={busy || retryRead}>
            <legend className="sr-only">{t({ key: "subscription.reasonLabel" })}</legend>
            {cancellationReasons.map(reason => <label key={reason.id}>
              <input type="radio" name="cancel-reason" value={reason.id} checked={flow.reason === reason.id} onChange={() => { if (isCurrent() && !boundary) flow.selectReason(reason.id); }}/>
              {t({ key: `subscription.${reasonCopy[reason.id]}` })}
            </label>)}
          </fieldset>
          {!retryRead && <div className="cancellation-pause">
            <p>{t({ key: "subscription.pauseDetail" })}</p>
            <Button variant="quiet" data-retention="pause-reason" disabled={busy} onClick={event => showBoundary("pause", event.currentTarget)}>{t({ key: "subscription.pause" })}</Button>
          </div>}
          {periodEnd && <div className="cancellation-confirmation">
            <strong>{t({ key: "subscription.finalCheck" })}</strong>
            <p>{t({ key: "subscription.finalDetail", values: { date: subscriptionDate(periodEnd, locale) } })}</p>
          </div>}
          {error && <p className="subscription-error" role="alert">{error}</p>}
          {flow.step === "saving" && <p role="status">{t({ key: "subscription.scheduling" })}</p>}
          <div className="subscription-actions">
            <Button type="submit" variant="danger" data-confirm-cancellation pending={busy} disabled={!flow.reason}>{t({ key: retryRead ? "subscription.retryCancellationRead" : error ? "subscription.retryCancellation" : "subscription.confirmCancel" })}</Button>
            {!retryRead && <Button variant="quiet" className="cancellation-back" disabled={busy} onClick={backToOffer}>{t({ key: "subscription.back" })}</Button>}
          </div>
        </form>}
        {surveyLoading && <p role="status">{t({ key: "subscription.reloadingCancellation" })}</p>}
        {feedback && <div className="cancellation-survey-body">
          {flow.step === "thanks" ? <div className="cancellation-thanks" role="status"><CircleCheck aria-hidden="true"/><p>{t({ key: "subscription.thanks" })}</p></div> : <form data-feedback-request={flow.request && "answer" in flow.request ? flow.request.id : undefined} onSubmit={submit}>
            {flow.cancellation && <p>{t({ key: "subscription.feedbackDetail", values: { date: subscriptionDate(flow.cancellation.endsAt, locale) } })}</p>}
            <label htmlFor="cancellation-answer">{t({ key: "subscription.feedbackQuestion" })}</label>
            <textarea id="cancellation-answer" data-feedback-answer rows={3} placeholder={t({ key: "subscription.feedbackPlaceholder" })} value={flow.answer} disabled={busy || retryRead} aria-invalid={!!answerError} aria-describedby={answerError ? "cancellation-feedback-error" : undefined} onChange={event => { if (isCurrent() && !boundary) flow.editAnswer(event.target.value); }} onKeyDown={feedbackKey}/>
            {error && <p id="cancellation-feedback-error" className="subscription-error" role="alert">{error}</p>}
            {["feedback-saving", "feedback-reloading"].includes(flow.step) && <p role="status">{t({ key: flow.step === "feedback-saving" ? "subscription.savingFeedback" : "subscription.reloadingFeedback" })}</p>}
            <Button type="submit" data-submit-feedback pending={busy}>{t({ key: retryRead ? "subscription.retryFeedbackRead" : error ? "subscription.retryFeedback" : "subscription.submitFeedback" })}</Button>
          </form>}
        </div>}
      </>}
    </div>
  </Dialog>;
}
