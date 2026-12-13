import { invoiceStatusLabels } from "../model/invoice-status-labels";
import { formatDateOnly, formatMoney } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import type { PreviewScope } from "@/features/preview";
import { useEffect,useRef } from "react";
import { useInvoiceEntry } from "../hooks/use-invoice-entry";
import { usePaymentConnection } from "../hooks/use-payment-connection";
import type { InvoiceDocument,InvoicePresentation } from "../model/invoice-types";
import { InvoiceDocumentReadonly } from "./invoice-document-readonly";
import { InvoicePreviewPanels,type InvoicePreviewPanel } from "./invoice-preview-panels";
// 기능 : 저장된 문서를 고객 형태로 표시하고 결제 연결·문서 상태를 독립 조회한다.
export function InvoiceCustomerPreview({ document: row, presentation, scope, panel, onPanel, onBack, available }: { document: InvoiceDocument; presentation: InvoicePresentation; scope: PreviewScope; panel: InvoicePreviewPanel | null; onPanel(value: InvoicePreviewPanel | null): void; onBack(): void; available(): boolean }) {
  const { t, locale } = useLocale();
  const payment = usePaymentConnection(scope); const entry = useInvoiceEntry(); const heading = useRef<HTMLHeadingElement>(null); const returnTo = useRef<InvoicePreviewPanel | null>(null); const root = useRef<HTMLElement>(null); const initialFocus = useRef(false); const paymentStatus = useRef<HTMLDivElement>(null); const retryFocus = useRef<{ key: string; node: HTMLElement } | null>(null);
  const panelFocus = useRef<{ key: string; panel: InvoicePreviewPanel; anchor: HTMLElement | null } | null>(null);
  // 기능 : 현재 저장 조회를 소비하는 읽기 제어만 실행한다.
  function current() { return entry.isCurrent() && available(); }
  // 기능 : 패널 진입/닫기를 현재 URL 방문에 연결한다.
  function changePanel(value: InvoicePreviewPanel | null) { if (!entry.isCurrent() || value !== null && (!current() || panel !== null)) return; onPanel(value); }
  // 기능 : 직접 진입의 제목 초점은 현재 페이지가 소유한 경우 한 번만 적용한다.
  useEffect(function focusPreview() { if (initialFocus.current || !entry.isCurrent()) return; initialFocus.current = true; if (!panel && (document.activeElement === document.body || !!document.activeElement?.closest('.invoice-document'))) heading.current?.focus(); }, [entry, panel]);
  // 기능 : 패널 복귀 조회 중에는 제목에서 기다리고 같은 이력의 버튼에만 소유 초점을 복원한다.
  useEffect(function restoreFocus() {
    const previous = returnTo.current; returnTo.current = panel;
    if (panel || !entry.isCurrent()) { panelFocus.current = null; return; }
    if (previous && (document.activeElement === document.body || !!root.current?.querySelector('dialog')?.contains(document.activeElement))) panelFocus.current = { key: entry.key, panel: previous, anchor: heading.current };
    const target = panelFocus.current; if (!target) return;
    if (target.key !== entry.key || (document.activeElement !== document.body && document.activeElement !== target.anchor)) { panelFocus.current = null; return; }
    const trigger = root.current?.querySelector<HTMLButtonElement>(`[data-panel-trigger="${target.panel}"]`);
    if (!available() || trigger?.disabled) { target.anchor?.focus(); return; }
    panelFocus.current = null; trigger?.focus();
  }, [panel, entry, available]);
  // 기능 : 결제 부분 실패만 재조회하며 현재 상태 영역에 초점을 유지한다.
  function retryPayment() { if (!entry.isCurrent() || !payment.isError || !payment.isCurrent()) return; const node = paymentStatus.current; if (node && (node.contains(document.activeElement) || document.activeElement === document.body)) { node.focus(); retryFocus.current = { key: entry.key, node }; } void payment.retry(); }
  // 기능 : 결제 Retry의 진행/완료가 현재 방문의 상태 영역 초점만 유지한다.
  useEffect(function restorePaymentRetry() { const target = retryFocus.current; if (!target || payment.isFetching) return; retryFocus.current = null; if (target.key !== entry.key || !entry.isCurrent() || (document.activeElement !== target.node && document.activeElement !== document.body)) return; paymentStatus.current?.focus(); }, [entry, payment.isFetching, payment.errorUpdatedAt, payment.dataUpdatedAt]);
  return <section ref={root} className="invoice-customer-preview" data-invoice-id={row.id} data-payment-layout={presentation.paymentLayout}><nav><button onClick={() => { if (entry.isCurrent()) onBack(); }}>{t({ key: "invoice.previewBack" })}</button><span>{t({ key: "invoice.refreshSaved" })} {t({ key: invoiceStatusLabels[row.status] })}</span></nav><header className="invoice-preview-banner"><div><h1 data-invoice-heading ref={heading} tabIndex={-1}>{t({ key: "invoice.previewTitle" })}</h1></div><button data-panel-trigger="share" disabled={!current()} onClick={() => changePanel("share")}>{t({ key: "invoice.share" })}</button></header>{!available() && <p role="status">{t({ key: "invoice.refreshing" })}</p>}<div className="invoice-customer-layout"><div><InvoiceDocumentReadonly document={row} presentation={presentation} onTimesheet={() => changePanel("timesheet")} /><div className="invoice-preview-download"><button data-panel-trigger="pdf" disabled={!current()} onClick={() => changePanel("pdf")}>{t({ key: "invoice.pdf" })}</button></div></div><aside><div className="invoice-payment-card"><p>{row.companyName || row.senderName}</p><strong>{formatMoney(locale, (row.totalMinor - row.paidMinor) / 100, row.currency)}</strong><p>{t({ key: "invoice.paidLabel" })} {formatMoney(locale, row.paidMinor / 100, row.currency)}</p><p>{t({ key: "invoice.balanceDue" })}</p>{row.kind === "subscription" && <div className="invoice-subscription-copy"><b>{t({ key: "billing.eligibility" })}</b></div>}
    <div ref={paymentStatus} tabIndex={-1} className="invoice-payment-status">{payment.isPending || payment.isFetching ? <p role="status">{t({ key: "billing.paymentsLoad" })}</p> : payment.isError ? <p role="alert">{t({ key: "billing.paymentsError" })} <button onClick={retryPayment}>{t({ key: "billing.paymentsRetry" })}</button></p> : payment.data ? <><p data-connection-id={payment.data.id}>{t({ key: "billing.stripeConnected" })}</p><p>{t({ key: "billing.cardPayments" })} {payment.data.cardPayments ? t({ key: "invoice.on" }) : t({ key: "invoice.off" })}</p></> : <p>{t({ key: "invoice.paymentsDisconnected" })}</p>}<p>{t({ key: "billing.eligibility" })}</p>{presentation.otherPayment && <p>{t({ key: "billing.otherMethods" })}</p>}</div><footer>{t({ key: "invoice.dueOn" })} {formatDateOnly(locale, row.due)}</footer></div></aside></div>{panel && <InvoicePreviewPanels available={current} key={`${panel}:${entry.key}`} panel={panel} document={row} presentation={presentation} onClose={() => changePanel(null)} />}</section>;
}
