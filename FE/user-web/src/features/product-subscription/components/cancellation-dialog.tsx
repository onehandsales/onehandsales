import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { useCancellation } from "../hooks/use-cancellation";
import { cancellationDate, cancellationReasons, feedbackError } from "../model/cancellation";

// 기능 : 관찰된 안내·유지 제안·사유·설문을 한 모달에서 전환하고 키보드·IME·초점을 보존한다.
export function CancellationDialog({ flow }: { flow: ReturnType<typeof useCancellation> }) {
  const root = useRef<HTMLDivElement>(null), composing = useRef(false), boundaryTrigger = useRef<string | null>(null);
  const [boundary, setBoundary] = useState<string | null>(null);
  const feedback = flow.step.startsWith("feedback") || flow.step === "thanks";
  const answerError = feedback && flow.error ? feedbackError(flow.answer) : null;
  const surveyLoading = flow.step === "reloading";
  const busy = ["saving", "reloading", "feedback-saving", "feedback-reloading"].includes(flow.step);
  const retryRead = flow.step === "reload-error" || flow.step === "feedback-reload-error";
  const title = boundary ?? (feedback ? "Cancellation feedback" : flow.step === "impact" ? "Are you sure you want to cancel your subscription?" : flow.step === "offer" ? "One-time Special Offer" : "Why are you canceling?");
  // 기능 : 단계 변경으로 유실된 초점만 제목으로 복구하고 살아 있는 닫기/입력 초점은 유지한다.
  useEffect(function restoreStepFocus() {
    if (document.activeElement === document.body || !document.activeElement?.isConnected) root.current?.closest("dialog")?.querySelector<HTMLElement>("[data-dialog-heading]")?.focus();
  }, [flow.step, boundary]);
  // 기능 : 실제 클릭한 유지 제안 버튼을 기록하고 현재 단계 안에서 실행 경계만 안내한다.
  function showBoundary(label: string, trigger: HTMLButtonElement) { boundaryTrigger.current = trigger.dataset.retention ?? null; composing.current = false; setBoundary(label); }
  // 기능 : 경계 안내를 닫으면 기존 사유/단계와 실제 진입 초점을 복구한다.
  function hideBoundary() { composing.current = false; setBoundary(null); }
  // 기능 : 경계 화면이 원래 UI로 돌아온 뒤 연결된 진입 버튼에만 초점을 복구한다.
  useEffect(function restoreBoundaryFocus() { if (!boundary && boundaryTrigger.current) { const key = boundaryTrigger.current; boundaryTrigger.current = null; root.current?.querySelector<HTMLElement>(`[data-retention="${key}"]`)?.focus(); } }, [boundary]);
  // 기능 : 조합 중 다음 단계 확정을 막는다.
  function continueOffer() { if (!composing.current) flow.move("offer"); }
  // 기능 : 유지 제안 이후 사유 단계로 이동하되 조합 입력 확정은 기다린다.
  function continueReason() { if (!composing.current) flow.move("reason"); }
  // 기능 : Back은 사유/요청을 보존하면서 이전 단계의 조합 잠금을 폐기한다.
  function backToOffer() { composing.current = false; flow.move("offer"); }
  // 기능 : 영향 안내로 복귀할 때 진행 단계의 조합 상태만 초기화한다.
  function backToImpact() { composing.current = false; flow.move("impact"); }
  // 기능 : 입력 조합 시작을 현재 모달 수명에만 기록한다.
  function startComposition() { composing.current = true; }
  // 기능 : 입력 조합 종료 뒤 제출을 다시 허용한다.
  function endComposition() { composing.current = false; }
  // 기능 : 닫기/Escape는 조합 상태를 폐기하며 설문 닫기가 예약 취소로 이어지지 않는다.
  function close() { composing.current = false; if (boundary) hideBoundary(); else flow.close(); }
  // 기능 : 조합 중 제출을 막고 설문 오류는 입력으로 복귀시킨다.
  function submit(event: FormEvent) {
    event.preventDefault(); if (composing.current || busy) return;
    if (feedback) { if (feedbackError(flow.answer)) root.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus(); void flow.submitFeedback(); }
    else void flow.schedule();
  }
  // 기능 : 설문은 줄바꿈을 보존하고 관찰된 Cmd/Ctrl+Enter만 키보드 제출로 연결한다.
  function feedbackKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); if (!event.nativeEvent.isComposing && !composing.current && !busy && !retryRead) event.currentTarget.form?.requestSubmit(); }
  }
  return <Dialog className={`subscription-cancellation ${(feedback || surveyLoading) && !boundary ? "cancellation-survey" : ""}`} title={title} onClose={close}>
    <div ref={root} onCompositionStart={startComposition} onCompositionEnd={endComposition} data-cancellation-step={flow.step}>
      {boundary ? <div className="cancellation-boundary"><p>{boundary} is outside this local preview. No discount, pause, plan change or cancellation withdrawal was applied.</p><Button data-return-cancellation onClick={hideBoundary}>Back to cancellation</Button></div> : <>
        {flow.step === "impact" && <div className="cancellation-impact">
          <strong>Canceling your subscription will:</strong>
          <ul><li>Deactivate your projects, so clients can't sign outstanding contracts or pay invoices.</li><li>Restrict access to bookkeeping and dashboards.</li><li>Lose any active promos and special pricing on your account.</li></ul>
          <p>You can also <button data-retention="pause-impact" className="subscription-text-link" onClick={event => showBoundary("Pause subscription", event.currentTarget)}>pause your subscription.</button></p>
          <p className="subscription-mock-note">Historical impact notice. This local preview schedules a record only; existing access and data stay unchanged.</p>
          <Button variant="secondary" data-keep-subscription onClick={close}>I don't want to cancel</Button>
          <Button className="cancellation-danger" data-continue-cancel onClick={continueOffer}>Continue canceling</Button>
        </div>}
        {flow.step === "offer" && <div className="cancellation-offer"><p>Get 50% off your subscription for the next 3 months.</p><Button data-retention="redeem" onClick={event => showBoundary("Redeem offer", event.currentTarget)}>Redeem Now</Button><Button className="cancellation-danger" data-continue-reason onClick={continueReason}>Continue to cancel</Button><button className="subscription-text-link cancellation-back" onClick={backToImpact}>Back</button></div>}
        {["reason", "saving", "reload-error"].includes(flow.step) && <form onSubmit={submit}>
          <div className="cancellation-pause"><p><strong>Want to pause your subscription for free for 1, 2 or 3 months?</strong> All your data will be saved and you can keep using it after.</p><Button variant="secondary" data-retention="pause-reason" disabled={busy || retryRead} onClick={event => showBoundary("Pause subscription", event.currentTarget)}>Pause Subscription</Button></div>
          <fieldset className="cancellation-reasons" disabled={busy || retryRead}><legend className="sr-only">Cancellation reason</legend>{cancellationReasons.map(reason => <label key={reason.id}><input type="radio" name="cancel-reason" value={reason.id} checked={flow.reason === reason.id} onChange={() => flow.selectReason(reason.id)}/>{reason.label}</label>)}</fieldset>
          {flow.error && <p className="subscription-error" role="alert">{flow.error}</p>}
          {flow.request && <p className="subscription-request">Request: <code data-cancel-request>{flow.request.id}</code></p>}
          {busy && <p role="status">{flow.step === "saving" ? "Scheduling local cancellation…" : "Reloading saved cancellation…"}</p>}
          <Button type="submit" className="cancellation-danger" data-confirm-cancellation pending={busy} disabled={!flow.reason}>{retryRead ? "Retry saved cancellation" : flow.error ? "Retry cancellation" : "Cancel Subscription"}</Button>
          {!retryRead && <button type="button" className="subscription-text-link cancellation-back" disabled={busy} onClick={backToOffer}>Back</button>}
        </form>}
        {surveyLoading && <div className="cancellation-loading" role="status"><img src="/bonsai-auth/logo.png" alt="bonsai"/><span aria-hidden="true"/><p>Reloading saved cancellation…</p></div>}
        {feedback && <><img className="cancellation-survey-logo" src="/bonsai-auth/logo.png" alt="bonsai"/><div className="cancellation-survey-body">
          {flow.step === "thanks" ? <div className="cancellation-thanks" role="status"><CircleCheck aria-hidden="true"/><p>Thanks for your feedback!</p><small>Saved locally. No external survey was sent.</small></div> : <form onSubmit={submit}>
            <p className="cancellation-survey-intro"><strong>Your subscription is cancelled. Please help us improve by answering the following question:</strong></p>
            <p className="subscription-mock-note">Local cancellation scheduled for {flow.cancellation && cancellationDate(flow.cancellation.endsAt)}. Your current plan remains unchanged. Feedback is optional; closing this survey keeps the schedule.</p>
            <label htmlFor="cancellation-answer">Was there anything we could have done to improve the product for you?*</label>
            <textarea id="cancellation-answer" data-feedback-answer rows={1} placeholder="Type your answer here..." value={flow.answer} disabled={busy || retryRead} aria-invalid={!!answerError} aria-describedby={answerError ? "cancellation-feedback-error" : undefined} onChange={event => flow.editAnswer(event.target.value)} onKeyDown={feedbackKey}/>
            {flow.error && <p id="cancellation-feedback-error" className="subscription-error" role="alert">{flow.error}</p>}
            {flow.request && <p className="subscription-request">Request: <code data-feedback-request>{flow.request.id}</code></p>}
            {busy && <p role="status">{flow.step === "feedback-saving" ? "Saving local feedback…" : "Reloading saved feedback…"}</p>}
            <Button type="submit" data-submit-feedback pending={busy}>{retryRead ? "Retry saved feedback" : flow.error ? "Retry feedback" : "Submit"}</Button><span className="cancellation-shortcut">press <b>Cmd ⌘ + Enter ↵</b></span>
          </form>}
        </div></>}
      </>}
    </div>
  </Dialog>;
}
