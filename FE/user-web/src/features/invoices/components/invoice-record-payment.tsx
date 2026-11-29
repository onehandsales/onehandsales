import { useEffect, useId, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceDocument } from "../model/invoice-types";
import { usePaymentConnection } from "../hooks/use-payment-connection";
import { useInvoiceReceipt } from "../hooks/use-invoice-receipt";
import { invoiceMoney } from "../model/invoice-values";
// 기능 : 원본 더보기 메뉴와 수동 입금 진입을 키보드·초점 복귀·권한에 연결한다.
export function InvoiceRecordPayment({ row, scope, disabled, dirty, onSaved, onPayments }: { row: InvoiceDocument; scope: PreviewScope; disabled: boolean; dirty: boolean; onSaved(row: InvoiceDocument): void; onPayments(): void }) {
  const [menu, setMenu] = useState(false); const [open, setOpen] = useState(false); const [notice, setNotice] = useState(""); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menuId = useId();
  // 기능 : 메뉴를 닫고 기존 진입 버튼으로 초점을 복귀한다.
  function closeMenu() { setMenu(false); trigger.current?.focus(); }
  // 기능 : 메뉴 밖 클릭과 첫 항목 초점의 수명을 등록/해제한다.
  useEffect(function menuLifetime() { if (!menu) return; root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled')?.focus();
    // 기능 : 외부 클릭은 메뉴만 닫는다.
    function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setMenu(false); }
    document.addEventListener("pointerdown", outside); return function cleanup() { document.removeEventListener("pointerdown", outside); };
  }, [menu]);
  // 기능 : 모달 종료는 지급 설정/입금 이력과 독립적으로 입력을 폐기한다.
  function close() { setOpen(false); trigger.current?.focus(); }
  // 기능 : 실제 입금 저장 결과만 안내하며 외부 입금/메일 성공으로 설명하지 않는다.
  function saved(value: InvoiceDocument) { onSaved(value); setNotice(`Payment recorded locally. Balance: ${invoiceMoney(value.totalMinor - value.paidMinor)}. No funds or email were transferred.`); }
  return <div ref={root} className="invoice-actions" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMenu(false); }} onKeyDown={event => { if (!menu) return; if (event.key === "Escape") { event.stopPropagation(); closeMenu(); } if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled')?.focus(); } }}>
    <button ref={trigger} aria-label="Invoice actions" disabled={disabled} aria-expanded={menu} aria-haspopup="menu" aria-controls={menuId} onClick={() => { setNotice(""); setMenu(!menu); }}><MoreHorizontal size={22} /></button>
    {menu && <div id={menuId} className="invoice-action-menu" role="menu" aria-label="Invoice actions"><button role="menuitem" onClick={() => { closeMenu(); setOpen(true); }}>Record Payment</button>{["Download PDF", "Duplicate", "Invoice Settings", "Manage Reminders", "Delete"].map(label => <button key={label} role="menuitem" disabled title={label === "Download PDF" ? "Use Preview for the existing read-only PDF display. File downloads are unavailable." : "This action is outside the implemented local document actions."}>{label}</button>)}</div>}
    {notice && <p role="status" className="invoice-receipt-notice">{notice}</p>}
    {open && <InvoiceReceiptDialog row={row} scope={scope} dirty={dirty} onClose={close} onSaved={saved} onPayments={() => { close(); onPayments(); }} />}
  </div>;
}
// 기능 : 원본 구독 차단과 문서 근거의 일반 수동 입금 폼을 구분해 표시한다.
function InvoiceReceiptDialog({ row, scope, dirty, onClose, onSaved, onPayments }: { row: InvoiceDocument; scope: PreviewScope; dirty: boolean; onClose(): void; onSaved(row: InvoiceDocument): void; onPayments(): void }) {
  const payment = usePaymentConnection(scope); const form = useInvoiceReceipt(row, scope, onSaved, onClose); const error = useRef<HTMLParagraphElement>(null); const amount = useRef<HTMLInputElement>(null); const returning = useRef(false);
  // 기능 : Back은 입금 초안을 보존하고 입력 단계의 초점 복귀만 요청한다.
  function back() { returning.current = true; form.back(); }
  // 기능 : 확인 버튼이 제거된 뒤 보존된 입금액 필드로 초점을 복원한다.
  useEffect(function restoreInputFocus() { if (returning.current && !form.confirm) { returning.current = false; amount.current?.focus(); } }, [form.confirm]);
  const subscription = row.kind === "subscription"; const blocked = dirty || subscription || row.status === "Scheduled" || row.paidMinor >= row.totalMinor;
  // 기능 : 검증/저장 오류를 모달의 읽기 위치로 이동한다.
  useEffect(function focusError() { if (form.error) error.current?.focus(); }, [form.error]);
  return <Dialog title="Record Invoice Payment" className="invoice-receipt-dialog" onClose={form.close}>
    {blocked ? <><div className="invoice-payment-block"><p>Please complete your invoice before marking it as paid.</p>{dirty ? <p>Save or cancel your invoice changes before recording payment.</p> : subscription ? payment.isFetching ? <p role="status">Loading payment settings…</p> : payment.isError ? <p role="alert">Payment settings unavailable.<button onClick={() => void payment.refetch()}>Retry payment settings</button></p> : !payment.data?.cardPayments ? <p className="invoice-payment-block-error">Please enable credit card payments for this invoice.</p> : <p>Manual recording for subscriptions is not supported in this local preview. No payment was recorded.</p> : row.status === "Scheduled" ? <p>Disable auto-sending before recording a payment.</p> : <p>There is no outstanding balance on this invoice.</p>}</div>{subscription && !dirty && !payment.isFetching && !payment.isError && <button className="invoice-receipt-followup" onClick={onPayments}>Payment Methods</button>}</> : <form onSubmit={form.submit} onCompositionStart={() => { form.composing.current = true; }} onCompositionEnd={() => { form.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (form.composing.current || event.nativeEvent.isComposing)) event.preventDefault(); }}>
      <p className="invoice-local-note">Local manual record only. No funds are collected and no notification email is sent.</p><p>Outstanding balance: <strong>{invoiceMoney(row.totalMinor - row.paidMinor)} USD</strong></p>
      {form.confirm ? <section><h3>Confirm local payment</h3><p>{form.draft.amount} USD · {form.draft.method} · {form.draft.day}</p><p className="invoice-message-preview">{form.draft.note}</p><p>Notify client: {form.draft.notify ? "Requested (local record only)" : "No"}</p>{form.draft.notify && <p className="invoice-message-preview">{form.draft.message}</p>}</section> : <fieldset disabled={form.pending}>
        <label><input type="radio" name="payment-size" checked={form.full} onChange={() => form.mode(true)} />Mark as fully paid</label><label><input type="radio" name="payment-size" checked={!form.full} onChange={() => form.mode(false)} />Record a partial payment</label>
        <label>Payment amount (USD)<input ref={amount} aria-label="Payment amount" inputMode="decimal" value={form.draft.amount} readOnly={form.full} onChange={event => form.change("amount", event.target.value)} /></label>
        <label>Payment method<select aria-label="Payment method" value={form.draft.method} onChange={event => form.change("method", event.target.value as typeof form.draft.method)}><option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="check">Check</option><option value="other">Other</option></select></label>
        <label>Date paid<input aria-label="Date paid" placeholder="YYYY-MM-DD" value={form.draft.day} onChange={event => form.change("day", event.target.value)} /></label><label>Internal note<textarea aria-label="Payment note" maxLength={5000} value={form.draft.note} onChange={event => form.change("note", event.target.value)} /></label>
        <label><input type="checkbox" checked={form.draft.notify} onChange={event => form.change("notify", event.target.checked)} />Notify client (local intent only)</label>{form.draft.notify && <label>Message<textarea aria-label="Payment notification message" maxLength={5000} value={form.draft.message} onChange={event => form.change("message", event.target.value)} /></label>}
      </fieldset>}
      {form.error && <p ref={error} tabIndex={-1} role="alert">{form.error}</p>}<footer className="invoice-dialog-actions"><button type="button" onClick={form.close}>Cancel</button>{form.confirm && <button type="button" disabled={form.pending} onClick={back}>Back</button>}<button type="submit" className="invoice-primary" disabled={form.pending}>{form.pending ? "Saving…" : form.confirm ? "Confirm local payment" : "Review payment"}</button></footer>
    </form>}
  </Dialog>;
}
// 기능 : 누적 Paid·잔액과 독립 입금 ID를 표시하고 실제 은행/Stripe 영수증과 구분한다.
export function InvoiceReceiptHistory({ row }: { row: InvoiceDocument }) { return <section className="invoice-receipt-history"><h3>Payments recorded locally</h3><p>Paid: {invoiceMoney(row.paidMinor)}</p><p>Balance: {invoiceMoney(row.totalMinor - row.paidMinor)}</p>{row.receipts.length === 0 ? <p>No manual payments recorded.</p> : row.receipts.map(receipt => <div key={receipt.id} data-payment-record-id={receipt.id}><p>{invoiceMoney(receipt.amountMinor)} · {receipt.method} · {receipt.day}</p>{receipt.note && <p className="invoice-message-preview">{receipt.note}</p>}<small>{receipt.notify ? "Notification requested locally; no email sent." : "No notification requested."}</small></div>)}</section>; }
