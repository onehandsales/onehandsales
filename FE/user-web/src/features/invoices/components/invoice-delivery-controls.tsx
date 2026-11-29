import { CalendarDays, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceDocument } from "../model/invoice-types";
import { useInvoiceDelivery } from "../hooks/use-invoice-delivery";
import { invoiceDate } from "../model/invoice-values";
// 기능 : 원본 발송 분리 버튼·달력 오류와 문서 근거의 로컬 확인 흐름을 표시한다.
export function InvoiceDeliveryControls({ row, scope, dirty, disabled, onSaved }: { row: InvoiceDocument; scope: PreviewScope; dirty: boolean; disabled: boolean; onSaved(row: InvoiceDocument): void }) {
  const flow = useInvoiceDelivery(row, scope, dirty, onSaved); const error = useRef<HTMLParagraphElement>(null); const origin = useRef<HTMLButtonElement | null>(null);
  const recipient = useRef<HTMLSelectElement>(null); const subject = useRef<HTMLInputElement>(null); const returning = useRef(false);
  // 기능 : 오류를 발생시킨 실제 발송/달력 버튼을 초점 복귀 대상으로 기억한다.
  function open(mode: "send" | "schedule", trigger: HTMLButtonElement) { origin.current = trigger; flow.open(mode); }
  // 기능 : 오류 안내만 닫고 실제 진입 버튼으로 돌아간다.
  function dismissError() { flow.dismissError(); origin.current?.focus(); }
  // 기능 : Back은 입력을 보존하고 재렌더 뒤 폼으로 돌아갈 초점 의도만 남긴다.
  function back() { returning.current = true; flow.back(); }
  // 기능 : 재조회가 끝난 입력 단계에서 수신자 또는 제목에 키보드 초점을 복원한다.
  useEffect(function restoreInputFocus() { if (returning.current && flow.stage === "compose" && !flow.choices.isFetching) { returning.current = false; (recipient.current ?? subject.current)?.focus(); } }, [flow.stage, flow.choices.isFetching]);
  // 기능 : 비동기 저장 오류를 현재 모달 안에서 읽도록 초점을 이동한다.
  useEffect(function focusError() { if (flow.error && flow.stage) error.current?.focus(); }, [flow.error, flow.stage]);
  return <><div className="invoice-send-buttons"><button className="invoice-primary" disabled={disabled || flow.pending || row.paidMinor > 0} onClick={event => open("send", event.currentTarget)}>{row.status === "Sent" ? "Send Again" : "Send Now"}</button><button className="invoice-primary" disabled={disabled || flow.pending || row.paidMinor > 0} title="Schedule to send automatically" aria-label={flow.active ? "Manage scheduled invoice" : "Schedule to send automatically"} onClick={event => open("schedule", event.currentTarget)}><CalendarDays size={20} /></button></div>
    {flow.error && !flow.stage && <div className="invoice-toast invoice-delivery-error"><span role="alert">{flow.error}</span><button aria-label="Dismiss delivery error" onClick={dismissError}><X size={18} /></button></div>}
    {flow.notice && <span role="status" className="invoice-delivery-notice">{flow.notice}</span>}
    {flow.stage && <Dialog className="invoice-delivery-dialog" title={flow.stage === "cancel" || flow.draft.mode === "schedule" ? "Schedule Invoice" : "Send Invoice"} onClose={flow.close} description="Local preview only. No email, automatic billing or payment is performed.">
      <form onSubmit={flow.submit} onCompositionStart={() => { flow.composing.current = true; }} onCompositionEnd={() => { flow.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (flow.composing.current || event.nativeEvent.isComposing)) event.preventDefault(); }}>
        {flow.stage === "intro" && <p>Schedule this saved invoice for {invoiceDate(row.issued)} at 00:00 UTC?</p>}
        {flow.stage === "cancel" && <p data-delivery-id={flow.active?.id}>Cancel the local reservation for {invoiceDate(row.issued)}? The invoice and its items remain saved.</p>}
        {flow.stage === "compose" && <fieldset disabled={flow.pending}>{flow.choices.isFetching ? <p role="status">Loading recipients…</p> : flow.choices.isError ? <p role="alert">{flow.choices.error.message}<button type="button" onClick={() => void flow.choices.refetch()}>Retry recipients</button></p> : !flow.contacts.length ? <p role="status">No contacts available for this client.</p> : <label>To<select ref={recipient} aria-label="Invoice recipient" value={flow.selected[0] ?? ""} onChange={event => flow.change("contactIds", [event.target.value])}>{flow.contacts.map(contact => <option key={contact.id} value={contact.id}>{contact.name} · {contact.email}</option>)}</select></label>}<label>Subject<input ref={subject} aria-label="Invoice email subject" value={flow.draft.subject} maxLength={200} required onChange={event => flow.change("subject", event.target.value)} /></label><label>Message<textarea aria-label="Invoice email message" placeholder="Add a message for your client" value={flow.draft.message} maxLength={5000} onChange={event => flow.change("message", event.target.value)} /></label>{row.content.attachments.map(file => <label key={file.id}><input type="checkbox" checked={flow.draft.attachmentIds.includes(file.id)} onChange={event => flow.change("attachmentIds", event.target.checked ? [...flow.draft.attachmentIds, file.id] : flow.draft.attachmentIds.filter(id => id !== file.id))} />{file.name} (local file)</label>)}</fieldset>}
        {flow.stage === "confirm" && <section><h3>Confirm {flow.draft.mode === "schedule" ? "scheduled delivery" : "local sending"}</h3><p>{flow.contacts.filter(contact => flow.draft.contactIds.includes(contact.id)).map(contact => contact.email).join(", ")}</p><p>{flow.draft.subject}</p><p className="invoice-message-preview">{flow.draft.message || "No message"}</p><p>{flow.draft.attachmentIds.length} saved attachment(s)</p>{flow.draft.mode === "schedule" && <p>{invoiceDate(row.issued)} · 00:00 UTC</p>}</section>}
        {flow.error && <p ref={error} tabIndex={-1} role="alert">{flow.error}</p>}<footer className="invoice-dialog-actions"><button type="button" onClick={flow.close}>Cancel</button>{flow.stage === "confirm" && <button type="button" disabled={flow.pending} onClick={back}>Back</button>}<button type="submit" className="invoice-primary" disabled={flow.pending || (flow.stage === "compose" && (flow.choices.isFetching || flow.choices.isError || !flow.contacts.length))}>{flow.pending ? "Saving…" : flow.stage === "cancel" ? "Disable Auto-Sending" : flow.stage === "intro" ? "Schedule Invoice" : flow.stage === "compose" ? "Review delivery" : flow.draft.mode === "schedule" ? "Confirm local schedule" : "Confirm local send"}</button></footer>
      </form></Dialog>}
  </>;
}
// 기능 : 발송·예약·취소의 실제 저장 ID와 시각을 보여 주되 배달/열람으로 표시하지 않는다.
export function InvoiceDeliveryHistory({ row }: { row: InvoiceDocument }) { return row.deliveries.length > 0 && <section className="invoice-delivery-history"><h3>Local delivery records</h3>{row.deliveries.map(value => <p key={value.id} data-delivery-id={value.id}><strong>{value.cancelledAt !== null ? "Schedule cancelled" : value.mode === "schedule" ? "Scheduled" : "Sent (local mock)"}</strong><br />{value.recipients.map(contact => contact.email).join(", ")}<br /><time>{new Date(value.scheduledAt ?? value.createdAt).toISOString()}</time></p>)}</section>; }
