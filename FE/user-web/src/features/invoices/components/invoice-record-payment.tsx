import { formatDateOnly, formatMoney } from "@/lib/i18n/formatters";
import { billingReceiptError } from "../model/billing-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { MoreHorizontal } from "lucide-react";
import { useEffect,useId,useRef,useState,type FocusEvent,type KeyboardEvent } from "react";
import { useInvoiceActionFocus } from "../hooks/use-invoice-action-focus";
import { useInvoiceEntry } from "../hooks/use-invoice-entry";
import { useInvoiceReceipt } from "../hooks/use-invoice-receipt";
import { usePaymentConnection } from "../hooks/use-payment-connection";
import type { InvoiceDocument } from "../model/invoice-types";
// 기능 : 원본 더보기 메뉴와 수동 입금 진입을 키보드·초점 복귀·권한에 연결한다.
export function InvoiceRecordPayment({ row, scope, disabled, dirty, onSaved, onPayments, available, isDirty }: { row: InvoiceDocument; scope: PreviewScope; disabled: boolean; dirty: boolean; onSaved(row: InvoiceDocument): void; onPayments(returnTo: HTMLButtonElement | null): void; available(): boolean; isDirty(): boolean }) {
  const { t, locale } = useLocale();
  const entry = useInvoiceEntry(); const focus = useInvoiceActionFocus(); const [view, setView] = useState({ menu: false, open: false, epoch: 0 }); const live = useRef(view);
  const [notice, setNotice] = useState<number | null>(null); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menuId = useId();
  // 기능 : 실제 방문과 현재 메뉴/모달 열기만 제어한다.
  function current() { return entry.isCurrent() && live.current.epoch === view.epoch; }
  // 기능 : 동기 상태 전환으로 이전 메뉴와 닫기 콜백을 폐기한다.
  function move(menu: boolean, open: boolean) { live.current = { menu, open, epoch: live.current.epoch + 1 }; setView(live.current); }
  // 기능 : 메뉴 종료는 외부 초점을 유지하고 소유 초점만 진입점으로 돌린다.
  function closeMenu(restore = true) { if (!current() || !view.menu) return; if (restore) focus.request(trigger.current, root.current); move(false, false); }
  // 기능 : 현재 조회와 권한이 준비된 문서에서만 메뉴를 연다.
  function toggleMenu() { if (!current() || !available() || view.open) return; focus.discard(); setNotice(null); move(!view.menu, false); }
  // 기능 : 이전 조회/메뉴의 Record Payment 이벤트는 무시한다.
  function openReceipt() { if (!current() || !available() || !view.menu) return; move(false, true); }
  // 기능 : 모달 종료는 현재 입력만 폐기하고 실제 외부 초점을 유지한다.
  function close() { if (!current() || !view.open) return false; focus.request(trigger.current, root.current); move(false, false); return true; }
  // 기능 : 확정된 같은 문서의 receipt만 부모 저장본과 로컬 안내에 반영한다.
  function saved(value: InvoiceDocument) { if (!current() || !view.open || value.id !== row.id) return; onSaved(value); setNotice(value.totalMinor - value.paidMinor); }
  // 기능 : 현재 구독 차단에서만 결제 설정으로 전환하고 두 모달을 겹치지 않는다.
  function payments() { if (!current() || !available() || !view.open) return; if (close()) { focus.discard(); onPayments(trigger.current); } }
  const menuHandlers = useRef({ current, available, closeMenu }); menuHandlers.current = { current, available, closeMenu };
  // 기능 : 바깥 클릭/첫 메뉴 초점을 현재 메뉴 수명으로 등록한다.
  useEffect(function menuLifetime() {
    if (!view.menu) return; if (menuHandlers.current.current() && menuHandlers.current.available()) root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled')?.focus();
    // 기능 : 현재 메뉴의 바깥 클릭은 외부 초점을 그대로 둔다.
    function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) menuHandlers.current.closeMenu(false); }
    document.addEventListener('pointerdown', outside); return function cleanup() { document.removeEventListener('pointerdown', outside); };
  }, [view.menu, view.epoch]);
  // 기능 : 새 문서 편집은 이전 입금 성공 안내를 지운다.
  useEffect(function discardNotice() { if (dirty) setNotice(null); }, [dirty]);
  // 기능 : 메뉴 밖 초점 이동은 현재 메뉴만 닫고 외부 목적지를 보존한다.
  function blur(event: FocusEvent<HTMLDivElement>) { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeMenu(false); }
  // 기능 : 현재 메뉴의 Escape와 방향키만 처리한다.
  function keyDown(event: KeyboardEvent<HTMLDivElement>) { if (!current() || !view.menu) return; if (event.key === "Escape") { event.stopPropagation(); closeMenu(); } if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); root.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled')?.focus(); } }
  return <div ref={root} className="invoice-actions" onBlur={blur} onKeyDown={keyDown}>
    <button ref={trigger} aria-label={t({ key: "billing.invoiceActions" })} disabled={disabled} aria-expanded={view.menu} aria-haspopup="menu" aria-controls={menuId} onClick={toggleMenu}><MoreHorizontal size={22} /></button>
    {view.menu && <div id={menuId} className="invoice-action-menu" role="menu" aria-label={t({ key: "billing.invoiceActions" })}><button role="menuitem" disabled={disabled || !available()} onClick={openReceipt}>{t({ key: "billing.recordPayment" })}</button></div>}
    {notice !== null && <p role="status" className="invoice-receipt-notice">{t({ key: "billing.received", values: { amount: formatMoney(locale, notice / 100, row.currency) } })}</p>}
    {view.open && <InvoiceReceiptDialog row={row} scope={scope} dirty={isDirty()} available={() => current() && available() && !isDirty()} onClose={close} onSaved={saved} onPayments={payments} />}
  </div>;
}
// 기능 : 원본 구독 차단과 문서 근거의 일반 수동 입금 폼을 구분해 표시한다.
function InvoiceReceiptDialog({ row, scope, dirty, onClose, onSaved, onPayments, available }: { row: InvoiceDocument; scope: PreviewScope; dirty: boolean; onClose(): void; onSaved(row: InvoiceDocument): void; onPayments(): void; available(): boolean }) {
  const { t, locale } = useLocale();
  const payment = usePaymentConnection(scope); const form = useInvoiceReceipt(row, scope, onSaved, onClose, () => available() && !blocked);
  const subscription = row.kind === "subscription"; const blocked = dirty || subscription || row.status === "Scheduled" || row.paidMinor >= row.totalMinor;
  // 기능 : 현재 구독 모달의 조회가 준비된 경우에만 결제 설정 진입을 허용한다.
  function openPayments() { if (form.current() && payment.isCurrent() && !payment.isFetching && !payment.isError) onPayments(); }
  return <Dialog title={t({ key: "billing.recordTitle" })} className="invoice-receipt-dialog" onClose={form.close} canRestoreFocus={() => false}>
    {blocked ? <><div className="invoice-payment-block"><p>{t({ key: "billing.finishInvoice" })}</p>{dirty ? <p>{t({ key: "billing.saveFirst" })}</p> : subscription ? payment.isFetching ? <p role="status">{t({ key: "billing.paymentsLoad" })}</p> : payment.isError ? <p role="alert">{t({ key: "billing.paymentsError" })}<button onClick={payment.retry}>{t({ key: "billing.paymentsRetry" })}</button></p> : !payment.data?.cardPayments ? <p className="invoice-payment-block-error">{t({ key: "billing.enableCard" })}</p> : <p>{t({ key: "billing.subscriptionManual" })}</p> : row.status === "Scheduled" ? <p>{t({ key: "billing.disableFirst" })}</p> : <p>{t({ key: "billing.noOutstanding" })}</p>}</div>{subscription && !dirty && !payment.isFetching && !payment.isError && <button className="invoice-receipt-followup" onClick={openPayments}>{t({ key: "billing.payMethods" })}</button>}</> : <form ref={form.form} noValidate onSubmit={form.submit} {...form.formEvents}>
      <p>{t({ key: "billing.outstanding" })} <strong>{formatMoney(locale, (row.totalMinor - row.paidMinor) / 100, row.currency)} USD</strong></p>
      {form.confirm ? <section><h3 tabIndex={-1} data-receipt-confirm>{t({ key: "billing.confirmPayment" })}</h3><p>{form.draft.amount} USD · {t({ key: `billing.${form.draft.method}` })} · {formatDateOnly(locale, form.draft.day)}</p><p className="invoice-message-preview">{form.draft.note}</p><p>{t({ key: "billing.notify" })} · {form.draft.notify ? t({ key: "billing.requested" }) : t({ key: "billing.no" })}</p>{form.draft.notify && <p className="invoice-message-preview">{form.draft.message}</p>}</section> : <fieldset disabled={form.pending || !available()}>
        <label><input type="radio" name="payment-size" checked={form.full} onChange={() => form.mode(true)} />{t({ key: "billing.full" })}</label><label><input type="radio" name="payment-size" checked={!form.full} onChange={() => form.mode(false)} />{t({ key: "billing.part" })}</label>
        <label>{t({ key: "billing.amountUsd" })}<input {...form.field("amount")} aria-label={t({ key: "billing.inputAmount" })} inputMode="decimal" value={form.draft.amount} readOnly={form.full} onChange={event => form.change("amount", event.target.value)} /></label>
        <label>{t({ key: "billing.method" })}<select {...form.field("method")} aria-label={t({ key: "billing.method" })} value={form.draft.method} onChange={event => form.change("method", event.target.value as typeof form.draft.method)}><option value="bank">{t({ key: "billing.bank" })}</option><option value="cash">{t({ key: "billing.cash" })}</option><option value="check">{t({ key: "billing.check" })}</option><option value="other">{t({ key: "billing.other" })}</option></select></label>
        <label>{t({ key: "billing.datePaid" })}<input {...form.field("day")} aria-label={t({ key: "billing.datePaid" })} placeholder="YYYY-MM-DD" value={form.draft.day} onChange={event => form.change("day", event.target.value)} /></label><label>{t({ key: "billing.internalNote" })}<textarea {...form.field("note")} aria-label={t({ key: "billing.payNote" })} maxLength={5000} value={form.draft.note} onChange={event => form.change("note", event.target.value)} /></label>
        <label><input type="checkbox" checked={form.draft.notify} onChange={event => form.change("notify", event.target.checked)} />{t({ key: "billing.notify" })}</label>{form.draft.notify && <label>{t({ key: "billing.message" })}<textarea {...form.field("message")} aria-label={t({ key: "billing.notifyMessage" })} maxLength={5000} value={form.draft.message} onChange={event => form.change("message", event.target.value)} /></label>}
      </fieldset>}
      {form.error && <p id="invoice-receipt-error" data-receipt-error tabIndex={-1} role="alert">{locale === "en" ? form.error : t({ key: billingReceiptError(form.error) })}</p>}<footer className="invoice-dialog-actions"><button type="button" onClick={form.close}>{t({ key: "billing.cancel" })}</button>{form.confirm && <button type="button" disabled={form.pending || !available()} onClick={form.back}>{t({ key: "billing.back" })}</button>}<button type="submit" className="invoice-primary" disabled={form.pending || !available()}>{form.pending ? t({ key: "billing.save" }) : form.confirm ? t({ key: "billing.confirmPayment" }) : t({ key: "billing.reviewPayment" })}</button></footer>
    </form>}
  </Dialog>;
}
// 기능 : 누적 Paid·잔액과 독립 입금 ID를 표시하고 실제 은행/Stripe 영수증과 구분한다.
export function InvoiceReceiptHistory({ row }: { row: InvoiceDocument }) {
  const { t, locale } = useLocale(); return <section className="invoice-receipt-history"><h3>{t({ key: "billing.payments" })}</h3><p>{t({ key: "invoice.paidLabel" })} {formatMoney(locale, row.paidMinor / 100, row.currency)}</p><p>{t({ key: "billing.balanceLabel" })} {formatMoney(locale, (row.totalMinor - row.paidMinor) / 100, row.currency)}</p>{row.receipts.length === 0 ? <p>{t({ key: "billing.noPayments" })}</p> : row.receipts.map(receipt => <div key={receipt.id} data-payment-record-id={receipt.id}><p>{formatMoney(locale, receipt.amountMinor / 100, row.currency)} · {t({ key: `billing.${receipt.method}` })} · {formatDateOnly(locale, receipt.day)}</p>{receipt.note && <p className="invoice-message-preview">{receipt.note}</p>}<small>{receipt.notify ? t({ key: "billing.notificationRequested" }) : t({ key: "billing.notificationNone" })}</small></div>)}</section>; }
