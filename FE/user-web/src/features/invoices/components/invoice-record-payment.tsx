import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { MoreHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceDocument } from "../model/invoice-types";
import { usePaymentConnection } from "../hooks/use-payment-connection";
import { useInvoiceReceipt } from "../hooks/use-invoice-receipt";
import { useInvoiceActionFocus } from "../hooks/use-invoice-action-focus";
import { useInvoiceEntry } from "../hooks/use-invoice-entry";
import { invoiceMoney } from "../model/invoice-values";
// 기능 : 원본 더보기 메뉴와 수동 입금 진입을 키보드·초점 복귀·권한에 연결한다.
export function InvoiceRecordPayment({ row, scope, disabled, dirty, onSaved, onPayments, available, isDirty }: { row: InvoiceDocument; scope: PreviewScope; disabled: boolean; dirty: boolean; onSaved(row: InvoiceDocument): void; onPayments(): void; available(): boolean; isDirty(): boolean }) {
  const entry = useInvoiceEntry(); const focus = useInvoiceActionFocus(); const [view, setView] = useState({ menu: false, open: false, epoch: 0 }); const live = useRef(view);
  const [notice, setNotice] = useState(""); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menuId = useId();
  // 기능 : 실제 방문과 현재 메뉴/모달 열기만 제어한다.
  function current() { return entry.isCurrent() && live.current.epoch === view.epoch; }
  // 기능 : 동기 상태 전환으로 이전 메뉴와 닫기 콜백을 폐기한다.
  function move(menu: boolean, open: boolean) { live.current = { menu, open, epoch: live.current.epoch + 1 }; setView(live.current); }
  // 기능 : 메뉴 종료는 외부 초점을 유지하고 소유 초점만 진입점으로 돌린다.
  function closeMenu(restore = true) { if (!current() || !view.menu) return; const owns = document.activeElement === document.body || root.current?.contains(document.activeElement); move(false, false); if (restore && owns) trigger.current?.focus(); }
  // 기능 : 현재 조회와 권한이 준비된 문서에서만 메뉴를 연다.
  function toggleMenu() { if (!current() || !available() || view.open) return; focus.discard(); setNotice(""); move(!view.menu, false); }
  // 기능 : 이전 조회/메뉴의 Record Payment 이벤트는 무시한다.
  function openReceipt() { if (!current() || !available() || !view.menu) return; move(false, true); }
  // 기능 : 모달 종료는 현재 입력만 폐기하고 실제 외부 초점을 유지한다.
  function close() { if (!current() || !view.open) return false; focus.request(trigger.current, root.current); move(false, false); return true; }
  // 기능 : 확정된 같은 문서의 receipt만 부모 저장본과 로컬 안내에 반영한다.
  function saved(value: InvoiceDocument) { if (!current() || !view.open || value.id !== row.id) return; onSaved(value); setNotice(`Payment recorded locally. Balance: ${invoiceMoney(value.totalMinor - value.paidMinor)}. No funds or email were transferred.`); }
  // 기능 : 현재 구독 차단에서만 결제 설정으로 전환하고 두 모달을 겹치지 않는다.
  function payments() { if (!current() || !available() || !view.open) return; if (close()) { focus.discard(); onPayments(); } }
  const menuHandlers = useRef({ current, available, closeMenu }); menuHandlers.current = { current, available, closeMenu };
  // 기능 : 바깥 클릭/첫 메뉴 초점을 현재 메뉴 수명으로 등록한다.
  useEffect(function menuLifetime() {
    if (!view.menu) return; if (menuHandlers.current.current() && menuHandlers.current.available()) root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled')?.focus();
    // 기능 : 현재 메뉴의 바깥 클릭은 외부 초점을 그대로 둔다.
    function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) menuHandlers.current.closeMenu(false); }
    document.addEventListener('pointerdown', outside); return function cleanup() { document.removeEventListener('pointerdown', outside); };
  }, [view.menu, view.epoch]);
  // 기능 : 새 문서 편집은 이전 입금 성공 안내를 지운다.
  useEffect(function discardNotice() { if (dirty) setNotice(''); }, [dirty]);
  // 기능 : 메뉴 밖 초점 이동은 현재 메뉴만 닫고 외부 목적지를 보존한다.
  function blur(event: FocusEvent<HTMLDivElement>) { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeMenu(false); }
  // 기능 : 현재 메뉴의 Escape와 방향키만 처리한다.
  function keyDown(event: KeyboardEvent<HTMLDivElement>) { if (!current() || !view.menu) return; if (event.key === "Escape") { event.stopPropagation(); closeMenu(); } if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled')?.focus(); } }
  return <div ref={root} className="invoice-actions" onBlur={blur} onKeyDown={keyDown}>
    <button ref={trigger} aria-label="Invoice actions" disabled={disabled} aria-expanded={view.menu} aria-haspopup="menu" aria-controls={menuId} onClick={toggleMenu}><MoreHorizontal size={22} /></button>
    {view.menu && <div id={menuId} className="invoice-action-menu" role="menu" aria-label="Invoice actions"><button role="menuitem" disabled={disabled || !available()} onClick={openReceipt}>Record Payment</button>{["Download PDF", "Duplicate", "Invoice Settings", "Manage Reminders", "Delete"].map(label => <button key={label} role="menuitem" disabled title={label === "Download PDF" ? "Use Preview for the existing read-only PDF display. File downloads are unavailable." : "This action is outside the implemented local document actions."}>{label}</button>)}</div>}
    {notice && <p role="status" className="invoice-receipt-notice">{notice}</p>}
    {view.open && <InvoiceReceiptDialog row={row} scope={scope} dirty={isDirty()} available={() => current() && available() && !isDirty()} onClose={close} onSaved={saved} onPayments={payments} />}
  </div>;
}
// 기능 : 원본 구독 차단과 문서 근거의 일반 수동 입금 폼을 구분해 표시한다.
function InvoiceReceiptDialog({ row, scope, dirty, onClose, onSaved, onPayments, available }: { row: InvoiceDocument; scope: PreviewScope; dirty: boolean; onClose(): void; onSaved(row: InvoiceDocument): void; onPayments(): void; available(): boolean }) {
  const payment = usePaymentConnection(scope); const form = useInvoiceReceipt(row, scope, onSaved, onClose, () => available() && !blocked);
  const subscription = row.kind === "subscription"; const blocked = dirty || subscription || row.status === "Scheduled" || row.paidMinor >= row.totalMinor;
  // 기능 : 현재 구독 모달의 조회가 준비된 경우에만 결제 설정 진입을 허용한다.
  function openPayments() { if (form.current() && payment.isCurrent() && !payment.isFetching && !payment.isError) onPayments(); }
  return <Dialog title="Record Invoice Payment" className="invoice-receipt-dialog" onClose={form.close} canRestoreFocus={() => false}>
    {blocked ? <><div className="invoice-payment-block"><p>Please complete your invoice before marking it as paid.</p>{dirty ? <p>Save or cancel your invoice changes before recording payment.</p> : subscription ? payment.isFetching ? <p role="status">Loading payment settings…</p> : payment.isError ? <p role="alert">Payment settings unavailable.<button onClick={payment.retry}>Retry payment settings</button></p> : !payment.data?.cardPayments ? <p className="invoice-payment-block-error">Please enable credit card payments for this invoice.</p> : <p>Manual recording for subscriptions is not supported in this local preview. No payment was recorded.</p> : row.status === "Scheduled" ? <p>Disable auto-sending before recording a payment.</p> : <p>There is no outstanding balance on this invoice.</p>}</div>{subscription && !dirty && !payment.isFetching && !payment.isError && <button className="invoice-receipt-followup" onClick={openPayments}>Payment Methods</button>}</> : <form ref={form.form} noValidate onSubmit={form.submit} {...form.formEvents}>
      <p className="invoice-local-note">Local manual record only. No funds are collected and no notification email is sent.</p><p>Outstanding balance: <strong>{invoiceMoney(row.totalMinor - row.paidMinor)} USD</strong></p>
      {form.confirm ? <section><h3 tabIndex={-1} data-receipt-confirm>Confirm local payment</h3><p>{form.draft.amount} USD · {form.draft.method} · {form.draft.day}</p><p className="invoice-message-preview">{form.draft.note}</p><p>Notify client: {form.draft.notify ? "Requested (local record only)" : "No"}</p>{form.draft.notify && <p className="invoice-message-preview">{form.draft.message}</p>}</section> : <fieldset disabled={form.pending || !available()}>
        <label><input type="radio" name="payment-size" checked={form.full} onChange={() => form.mode(true)} />Mark as fully paid</label><label><input type="radio" name="payment-size" checked={!form.full} onChange={() => form.mode(false)} />Record a partial payment</label>
        <label>Payment amount (USD)<input {...form.field("amount")} aria-label="Payment amount" inputMode="decimal" value={form.draft.amount} readOnly={form.full} onChange={event => form.change("amount", event.target.value)} /></label>
        <label>Payment method<select {...form.field("method")} aria-label="Payment method" value={form.draft.method} onChange={event => form.change("method", event.target.value as typeof form.draft.method)}><option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="check">Check</option><option value="other">Other</option></select></label>
        <label>Date paid<input {...form.field("day")} aria-label="Date paid" placeholder="YYYY-MM-DD" value={form.draft.day} onChange={event => form.change("day", event.target.value)} /></label><label>Internal note<textarea {...form.field("note")} aria-label="Payment note" maxLength={5000} value={form.draft.note} onChange={event => form.change("note", event.target.value)} /></label>
        <label><input type="checkbox" checked={form.draft.notify} onChange={event => form.change("notify", event.target.checked)} />Notify client (local intent only)</label>{form.draft.notify && <label>Message<textarea {...form.field("message")} aria-label="Payment notification message" maxLength={5000} value={form.draft.message} onChange={event => form.change("message", event.target.value)} /></label>}
      </fieldset>}
      {form.error && <p id="invoice-receipt-error" data-receipt-error tabIndex={-1} role="alert">{form.error}</p>}<footer className="invoice-dialog-actions"><button type="button" onClick={form.close}>Cancel</button>{form.confirm && <button type="button" disabled={form.pending || !available()} onClick={form.back}>Back</button>}<button type="submit" className="invoice-primary" disabled={form.pending || !available()}>{form.pending ? "Saving…" : form.confirm ? "Confirm local payment" : "Review payment"}</button></footer>
    </form>}
  </Dialog>;
}
// 기능 : 누적 Paid·잔액과 독립 입금 ID를 표시하고 실제 은행/Stripe 영수증과 구분한다.
export function InvoiceReceiptHistory({ row }: { row: InvoiceDocument }) { return <section className="invoice-receipt-history"><h3>Payments recorded locally</h3><p>Paid: {invoiceMoney(row.paidMinor)}</p><p>Balance: {invoiceMoney(row.totalMinor - row.paidMinor)}</p>{row.receipts.length === 0 ? <p>No manual payments recorded.</p> : row.receipts.map(receipt => <div key={receipt.id} data-payment-record-id={receipt.id}><p>{invoiceMoney(receipt.amountMinor)} · {receipt.method} · {receipt.day}</p>{receipt.note && <p className="invoice-message-preview">{receipt.note}</p>}<small>{receipt.notify ? "Notification requested locally; no email sent." : "No notification requested."}</small></div>)}</section>; }
