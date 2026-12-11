import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { projectDuration } from "@/features/projects";
import { useLocation } from "react-router-dom";
import { useInvoicePreviewShare } from "../hooks/use-invoice-preview-share";
import type { InvoiceDocument,InvoicePresentation } from "../model/invoice-types";
import { invoiceDate,invoiceMoney } from "../model/invoice-values";
import { InvoiceDocumentReadonly } from "./invoice-document-readonly";
export type InvoicePreviewPanel = "pdf" | "share" | "timesheet";
// 기능 : PDF 표시·시간표 snapshot·내부 링크 공유를 각각 읽기 전용 모달로 연결한다.
export function InvoicePreviewPanels({ panel, document: row, presentation, onClose, available }: { panel: InvoicePreviewPanel; document: InvoiceDocument; presentation: InvoicePresentation; onClose(): void; available(): boolean }) {
  const { t } = useLocale();
  const entries = row.content.items.flatMap(item => item.time ?? []);
  if (panel === "share") return <InvoiceSharePanel available={available} documentId={row.id} onClose={onClose} />;
  return <Dialog title={panel === "pdf" ? t({ key: "invoice.pdfTitle" }) : t({ key: "invoice.time" })} className="invoice-preview-panel" canRestoreFocus={() => false} onClose={onClose}>{panel === "pdf" ? <><p>PDF download is not available here. This is a read-only document view; no file is generated.</p><InvoiceDocumentReadonly document={row} presentation={presentation} /></> : <><p>{row.projectName} · Saved time records for invoice #{row.number}</p>{!presentation.timesheet ? <p>Timesheet display is disabled in invoice settings.</p> : !entries.length ? <p>No time records in this invoice.</p> : <div className="invoice-readonly-table"><table><thead><tr><th>Date</th><th>Task</th><th>Time</th><th>Rate</th><th>{t({ key: "invoice.amount" })}</th><th>Note</th></tr></thead><tbody>{entries.map(entry => <tr key={entry.id} data-time-id={entry.id} data-task-id={entry.taskId} data-member-id={entry.memberId}><td>{invoiceDate(entry.day)}</td><td>{entry.taskName || "Project time"}</td><td>{projectDuration(entry.seconds)}</td><td>{invoiceMoney(entry.rateMinor)}{t({ key: "invoice.unitHour" })}</td><td>{invoiceMoney(entry.amountMinor)}</td><td className="invoice-preserve-lines">{entry.note}</td></tr>)}</tbody></table></div>}<p className="invoice-local-note">These are the hours saved on this invoice.</p></>}<button type="button" onClick={onClose}>{t({ key: "invoice.close" })}</button></Dialog>;
}
// 기능 : 외부 수신자 발송 없이 같은 탭·권한의 로컬 미리보기 주소만 복사한다.
function InvoiceSharePanel({ documentId, onClose, available }: { documentId: string; onClose(): void; available(): boolean }) {
  const { t } = useLocale(); const location = useLocation(); const params = new URLSearchParams(location.search); params.set("view", "preview"); params.delete("panel"); const url = `${window.location.origin}/app/invoices/${encodeURIComponent(documentId)}?${params.toString()}${location.hash}`; const share = useInvoicePreviewShare(url, available); return <Dialog title={t({ key: "invoice.share" })} className="invoice-share-panel" canRestoreFocus={() => false} onClose={onClose}><label>Invoice link<input aria-label="Invoice link" value={url} readOnly onFocus={event => { if (share.current()) event.currentTarget.select(); }} /></label><button type="button" disabled={share.pending || !available()} onClick={() => void share.copy()}>Copy link</button>{share.notice && <p role="status">{share.notice}</p>}{share.error && <p role="alert">{share.error}</p>}<button type="button" onClick={onClose}>{t({ key: "invoice.close" })}</button></Dialog>; }
