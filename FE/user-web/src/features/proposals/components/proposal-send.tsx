import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { Link2, Mail } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { useProposalSend } from "../hooks/use-proposal-send";
import type { ProposalEmailDraft } from "../model/proposal-delivery";
import { proposalDisplayDate, proposalExpiryIssue } from "../model/proposal-delivery-copy";
import type { Proposal } from "../model/proposal-types";
import { ProposalDocument } from "./proposal-document";

// 기능 : 기존 메일 초안과 미리보기를 조합하고 확인 단계에서만 목 발송을 요청한다.
export function ProposalSend({ proposal, onClose, onSaved }: { proposal: Proposal; onClose(): void; onSaved(row: Proposal): void }) {
  const { t, locale } = useLocale();
  const form = useProposalSend(proposal, onSaved, onClose);
  const { draft, mutation, composition, original, close } = form;
  const [mode, setMode] = useState<"email" | "url">("email");
  const [preview, setPreview] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [documentOpen, setDocument] = useState(false);
  const returnFocus = useRef<{ owner: Element | null } | null>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const resumeEditing = useRef(false);
  const stage = useRef(0);
  const rendered = stage.current;
  const period = draft.expiration.kind === "days" ? String(draft.expiration.days) : draft.expiration.kind;
  const fieldMessage = form.field === "subject" ? "proposalDelivery.subjectError" : form.field === "body" ? "proposalDelivery.bodyError" :
    form.field === "recipient" ? "proposalDelivery.recipientError" : proposalExpiryIssue(form.invalid);

  // 기능 : 현재 화면만 전환하고 다시 열린 미리보기에서 이전 제어를 차단한다.
  function transition(change: () => void) {
    if (rendered !== stage.current || !form.current()) return;
    stage.current++;
    change();
  }

  // 기능 : 작성 단계는 검증만 하고 확인 단계의 제출을 저장 훅에 전달한다.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rendered !== stage.current) return;
    if (reviewing) void form.submit();
    else if (form.review()) transition(() => setReviewing(true));
    else if (preview) transition(() => setPreview(false));
  }

  // 기능 : 확인 화면의 내용과 이전 작성 화면 이벤트를 분리한다.
  function changeDraft(patch: Partial<ProposalEmailDraft>) {
    if (rendered === stage.current && !reviewing) form.change(patch);
  }

  // 기능 : 미리보기에서 숨겨졌던 오류 입력이 돌아오면 소유 초점을 해당 입력에 돌린다.
  useEffect(function focusRevealedInput() {
    if (preview || reviewing || form.field !== "body") return;
    const alert = form.root.current?.querySelector('[role="alert"]');
    if (document.activeElement === alert || document.activeElement === document.body) form.root.current?.querySelector<HTMLElement>('[data-send-field="body"]')?.focus();
  }, [form.field, form.root, preview, reviewing]);

  // 기능 : 확인 제목 또는 작성 단계로 돌아온 경우 실제 입력에 초점을 둔다.
  useEffect(function focusStage() {
    if (reviewing) reviewHeading.current?.focus();
    else if (resumeEditing.current) {
      resumeEditing.current = false;
      form.root.current?.querySelector<HTMLElement>('[data-send-field="subject"]')?.focus();
    }
  }, [reviewing, form.root]);

  // 기능 : 조합 확정 키가 현재 단계의 제출을 실행하지 않게 한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) {
      composition.confirm();
      event.preventDefault();
    }
  }

  // 기능 : 조회 상태와 관계없이 현재 중첩 미리보기만 닫는다.
  function closeDocument() {
    if (rendered !== stage.current || !mutation.current()) return;
    const active = document.activeElement;
    if (active === document.body || form.root.current?.querySelector(".proposal-preview-dialog")?.contains(active)) returnFocus.current = { owner: active };
    stage.current++;
    setDocument(false);
  }

  // 기능 : 미리보기 진입점에 소유 초점을 복구하고 조회 대기는 모달 제목에 둔다.
  useEffect(function restoreDocumentFocus() {
    const target = returnFocus.current;
    if (!target || documentOpen) return;
    const active = document.activeElement;
    if (!mutation.current() || (active !== target.owner && active !== document.body && active?.isConnected)) {
      returnFocus.current = null;
      return;
    }
    if (mutation.pending || !form.query.isCurrent() || form.query.isError) {
      const heading = form.root.current?.closest("dialog")?.querySelector<HTMLElement>("[data-dialog-heading]");
      heading?.focus();
      target.owner = heading ?? null;
      return;
    }
    returnFocus.current = null;
    form.root.current?.querySelector<HTMLElement>(".proposal-email-preview button")?.focus();
  });

  // 기능 : 유효한 미리보기 화면에서만 기존 브랜딩 설정 링크를 연다.
  function navigateBrand(event: MouseEvent<HTMLAnchorElement>) {
    if (rendered !== stage.current || !form.current()) event.preventDefault();
  }

  const recorded = original.status === "Sent";
  const expiry = draft.expiration.kind === "date" ? proposalDisplayDate(draft.expiration.date, locale) :
    draft.expiration.kind === "days" ? t({ key: "proposalDelivery.days", values: { count: draft.expiration.days } }) : t({ key: "proposalDelivery.none" });
  const disabled = mutation.pending || !form.query.isCurrent() || form.query.isError;
  return <Dialog title={t({ key: "proposalDelivery.sendTitle" })} className="proposal-send" onClose={close}>
    <div ref={form.root} className="proposal-delivery-content">
      {!form.saved && !reviewing && <div className="proposal-send-tabs">
        <Button variant="secondary" aria-pressed={mode === "email"} disabled={mutation.pending}
          onClick={() => transition(() => setMode("email"))}><Mail size={18} aria-hidden="true" />{t({ key: "proposalDelivery.email" })}</Button>
        <Button variant="secondary" aria-pressed={mode === "url"} disabled={mutation.pending}
          onClick={() => transition(() => setMode("url"))}><Link2 size={18} aria-hidden="true" />{t({ key: "proposalDelivery.url" })}</Button>
      </div>}
      {form.sent ? <div className="proposal-sent-confirmation" role="status" data-send-result tabIndex={-1} data-delivery-id={form.saved?.deliveries.at(-1)?.id}>
        <h3>{t({ key: "proposalDelivery.sent" })}</h3><p>{t({ key: "proposalDelivery.sentDetail" })}</p>
        <Button onClick={close}>{t({ key: "proposalDelivery.done" })}</Button>
      </div> : form.saved ? <div className="proposal-delivery-feedback">
        <p role="status">{t({ key: "proposalDelivery.savedLookup" })}</p>
        {mutation.error && <p role="alert" tabIndex={-1}>{t({ key: "proposalDelivery.lookupError" })}</p>}
        <Button pending={mutation.pending} onClick={() => void form.submit()}>{t({ key: "proposalDelivery.retryLookup" })}</Button>
        <Button variant="quiet" onClick={close}>{t({ key: "proposalDelivery.closeResult" })}</Button>
      </div> : mode === "url" ? <div className="proposal-url-unavailable">
        <p role="status">{t({ key: "proposalDelivery.urlUnavailable" })}</p>
        <Button variant="quiet" onClick={close}>{t({ key: "proposalDelivery.closeSharing" })}</Button>
      </div> : <form onSubmit={submit} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={keyDown}>
        <fieldset disabled={disabled}>
          {reviewing ? <section className="proposal-delivery-review">
            <h3 ref={reviewHeading} tabIndex={-1}>{t({ key: recorded ? "proposalDelivery.reviewReminder" : "proposalDelivery.reviewTitle" })}</h3>
            <dl>
              <dt>{t({ key: "proposalDelivery.to" })}</dt><dd>{draft.to}</dd>
              <dt>{t({ key: "proposalDelivery.expiryLabel" })}</dt><dd>{expiry}</dd>
              <dt>{t({ key: "proposalDelivery.subject" })}</dt><dd>{draft.subject}</dd>
              <dt>{t({ key: "proposalDelivery.body" })}</dt><dd className="proposal-delivery-message">{draft.body}</dd>
            </dl>
            <p>{t({ key: "proposalDelivery.recordHint" })}</p>
          </section> : <>
            <p>{t({ key: "proposalDelivery.sendIntro" })}</p>
            <div className="proposal-delivery-fields">
              <label>{t({ key: "proposalDelivery.to" })}<input data-send-field="recipient" aria-label={t({ key: "proposalDelivery.toName" })}
                aria-invalid={form.field === "recipient"} aria-describedby={form.field === "recipient" ? form.errorId : "proposal-recipient-hint"} readOnly value={draft.to} />
                <small id="proposal-recipient-hint">{t({ key: "proposalDelivery.toHelp" })}</small></label>
              <label>{t({ key: "proposalDelivery.expiryLabel" })}<select data-send-field="expiry" aria-label={t({ key: "proposalDelivery.sendExpiry" })}
                value={period} aria-invalid={form.field === "expiry"} aria-describedby={form.field === "expiry" ? form.errorId : undefined}
                onChange={event => changeDraft({ expiration: event.target.value === "none" ? { kind: "none" } :
                  event.target.value === "date" && original.expirationDate ? { kind: "date", date: original.expirationDate } : { kind: "days", days: Number(event.target.value) } })}>
                <option value="none">{t({ key: "proposalDelivery.none" })}</option>
                {[7, 14, 30, 60, 90].map(count => <option key={count} value={count}>{t({ key: "proposalDelivery.days", values: { count } })}</option>)}
                {original.expirationDate && <option value="date">{t({ key: "proposalDelivery.expires", values: { date: proposalDisplayDate(original.expirationDate, locale) } })}</option>}
              </select></label>
              <label>{t({ key: "proposalDelivery.subject" })}<input data-send-field="subject" aria-label={t({ key: "proposalDelivery.subjectName" })}
                value={draft.subject} aria-invalid={form.field === "subject"} aria-describedby={form.field === "subject" ? form.errorId : undefined}
                onChange={event => changeDraft({ subject: event.target.value })} /></label>
            </div>
            {preview ? <>
              <section className="proposal-email-preview" aria-label={t({ key: "proposalDelivery.previewTitle" })}>
                <OneHandBrand />
                <h3>{t({ key: "proposalDelivery.incoming", values: { sender: original.sender.name } })}</h3>
                <p className="proposal-delivery-message">{draft.body}</p>
                <Button type="button" style={{ background: original.branding.defaults.color }}
                  onClick={() => transition(() => setDocument(true))}>{t({ key: "proposalDelivery.view" })}</Button>
              </section>
              <div className="proposal-preview-links">
                <Button variant="quiet" onClick={() => transition(() => setPreview(false))}>{t({ key: "proposalDelivery.hidePreview" })}</Button>
                <Link to="/app/settings/branding" onClick={navigateBrand}>{t({ key: "proposalDelivery.brand" })}</Link>
              </div>
            </> : <>
              <label className="proposal-delivery-body">{t({ key: "proposalDelivery.body" })}
                <textarea data-send-field="body" aria-label={t({ key: "proposalDelivery.bodyName" })} value={draft.body}
                  aria-invalid={form.field === "body"} aria-describedby={form.field === "body" ? form.errorId : undefined}
                  onChange={event => changeDraft({ body: event.target.value })} /></label>
              <Button variant="quiet" onClick={() => transition(() => setPreview(true))}>{t({ key: "proposalDelivery.preview" })}</Button>
            </>}
          </>}
          <p id={form.errorId} role={form.invalid || mutation.error ? "alert" : undefined} tabIndex={-1}>
            {form.invalid ? t({ key: fieldMessage }) : mutation.error ? t({ key: "proposalDelivery.sendError" }) : null}
          </p>
        </fieldset>
        <footer className="proposal-delivery-footer">
          <Button variant="quiet" onClick={close}>{t({ key: "proposalDelivery.cancelSend" })}</Button>
          {reviewing && <Button variant="secondary" disabled={mutation.pending}
            onClick={() => transition(() => { resumeEditing.current = true; setPreview(false); setReviewing(false); })}>{t({ key: "proposalDelivery.editEmail" })}</Button>}
          <Button type="submit" disabled={disabled} pending={mutation.pending} pendingLabel={{ key: "proposalDelivery.savingSend" }}
            aria-label={reviewing ? t({ key: "proposalDelivery.confirmSend" }) : undefined}>
            {t({ key: reviewing ? mutation.error ? "proposalDelivery.retrySend" : recorded ? "proposalDelivery.confirmReminder" : "proposalDelivery.confirmSend" : "proposalDelivery.review" })}
          </Button>
        </footer>
      </form>}
      {documentOpen && <SendDocument proposal={original} onClose={closeDocument} />}
    </div>
  </Dialog>;
}

// 기능 : 메일 안 문서 미리보기의 이전 닫기가 다시 열린 창에 영향을 주지 않게 한다.
function SendDocument({ proposal, onClose }: { proposal: Proposal; onClose(): void }) {
  const { t } = useLocale();
  const lifetime = useProposalMutation();
  return <Dialog className="proposal-preview-dialog" title={t({ key: "proposal.previewTitle" })}
    onClose={() => { if (lifetime.close()) onClose(); }}><ProposalDocument proposal={proposal} /></Dialog>;
}
