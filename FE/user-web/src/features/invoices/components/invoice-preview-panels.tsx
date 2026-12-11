import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { projectDuration } from "@/features/projects";
import { useLocation } from "react-router-dom";
import { useInvoicePreviewShare } from "../hooks/use-invoice-preview-share";
import type { InvoiceDocument,InvoicePresentation } from "../model/invoice-types";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { invoiceMoney } from "../model/invoice-values";
import { InvoiceDocumentReadonly } from "./invoice-document-readonly";
export type InvoicePreviewPanel = "pdf" | "share" | "timesheet";
// 기능 : PDF 표시·시간표 snapshot·내부 링크 공유를 각각 읽기 전용 모달로 연결한다.
export function InvoicePreviewPanels({ panel, document: row, presentation, onClose, available }: { panel: InvoicePreviewPanel; document: InvoiceDocument; presentation: InvoicePresentation; onClose(): void; available(): boolean }) {
  const { t, locale } = useLocale();
  const entries = row.content.items.flatMap(item => item.time ?? []);
  if (panel === "share") return <InvoiceSharePanel available={available} documentId={row.id} onClose={onClose} />;
  return <Dialog title={panel === "pdf" ? t({ key: "invoice.pdfTitle" }) : t({ key: "invoice.time" })} className="invoice-preview-panel" canRestoreFocus={() => false} onClose={onClose}>{panel === "pdf" ? <><p>{t({ key: "invoice.pdfReadOnly" })}</p><InvoiceDocumentReadonly document={row} presentation={presentation} /></> : <><p>{row.projectName} · {t({ key: "invoice.previewTimesheet", values: { number: row.number } })}</p>{!presentation.timesheet ? <p>{t({ key: "invoice.previewTimeDisabled" })}</p> : !entries.length ? <p>{t({ key: "invoice.previewTimeEmpty" })}</p> : <div className="invoice-readonly-table"><table><thead><tr><th>{t({ key: "invoice.previewTimeDate" })}</th><th>{t({ key: "invoice.previewTimeTask" })}</th><th>{t({ key: "invoice.time" })}</th><th>{t({ key: "invoice.price" })}</th><th>{t({ key: "invoice.amount" })}</th><th>{t({ key: "invoice.notes" })}</th></tr></thead><tbody>{entries.map(entry => <tr key={entry.id} data-time-id={entry.id} data-task-id={entry.taskId} data-member-id={entry.memberId}><td>{formatDateOnly(locale, entry.day)}</td><td>{entry.taskName || t({ key: "invoice.projectTime" })}</td><td>{projectDuration(entry.seconds)}</td><td>{invoiceMoney(entry.rateMinor)}{t({ key: "invoice.unitHour" })}</td><td>{invoiceMoney(entry.amountMinor)}</td><td className="invoice-preserve-lines">{entry.note}</td></tr>)}</tbody></table></div>}<p className="invoice-local-note">{t({ key: "invoice.previewTimeSaved" })}</p></>}<button type="button" onClick={onClose}>{t({ key: "invoice.close" })}</button></Dialog>;
}
// 기능 : 외부 수신자 발송 없이 같은 탭·권한의 로컬 미리보기 주소만 복사한다.
function InvoiceSharePanel({ documentId, onClose, available }: { documentId: string; onClose(): void; available(): boolean }) {
  const { t } = useLocale(); const location = useLocation(); const params = new URLSearchParams(location.search); params.set("view", "preview"); params.delete("panel"); const url = `${window.location.origin}/app/invoices/${encodeURIComponent(documentId)}?${params.toString()}${location.hash}`; const share = useInvoicePreviewShare(url, available); return <Dialog title={t({ key: "invoice.share" })} className="invoice-share-panel" canRestoreFocus={() => false} onClose={onClose}><label>{t({ key: "invoice.previewLink" })}<input aria-label={t({ key: "invoice.previewLink" })} value={url} readOnly onFocus={event => { if (share.current()) event.currentTarget.select(); }} /></label><button type="button" disabled={share.pending || !available()} onClick={() => void share.copy()}>{t({ key: "invoice.previewLinkCopy" })}</button>{share.result === "copied" && <p role="status">{t({ key: "invoice.previewLinkCopied" })}</p>}{share.result === "failed" && <p role="alert">{t({ key: "invoice.previewLinkError" })}</p>}<button type="button" onClick={onClose}>{t({ key: "invoice.close" })}</button></Dialog>; }
