import { formatDateOnly, formatMoney, formatNumber } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { invoiceTotals } from "../model/invoice-content";
import type { InvoiceDocument,InvoicePresentation } from "../model/invoice-types";
import { InvoiceDocumentHeading } from "./invoice-document-heading";
import { InvoiceImages } from "./invoice-file-editor";
// 기능 : 문서 순서·원시 금액을 변경하지 않고 현재 표시 설정만 적용한다.
export function InvoiceDocumentReadonly({ document: row, presentation, onTimesheet }: { document: InvoiceDocument; presentation: InvoicePresentation; onTimesheet?: () => void }) {
  const { t, locale } = useLocale();
  const totals = invoiceTotals(row.content);
  const entries = row.content.items.flatMap(item => item.time ?? []);
  const days = entries.map(entry => entry.day).sort();
  const firstDay = days[0], lastDay = days.at(-1);
  const timesheetRange = firstDay && lastDay ? t({
    key: "invoice.previewTimeRange",
    values: {
      project: row.projectName,
      start: formatDateOnly(locale, firstDay, { year: "numeric", month: "short", day: "2-digit" }),
      end: formatDateOnly(locale, lastDay, { year: "numeric", month: "short", day: "2-digit" }),
    },
  }) : undefined;
  const units = { item: "invoice.unitItem", hour: "invoice.unitHour", day: "invoice.unitDay" } as const;

  // 기능 : 저장한 정수 금액과 문서 통화를 유지하며 현재 언어의 표시만 계산한다.
  function money(minor: number) { return formatMoney(locale, minor / 100, row.currency); }
  return <article className="invoice-document-paper invoice-readonly" data-layout={presentation.layout} data-invoice-id={row.id}><InvoiceImages content={row.content} fallbackLogo={row.branding?.logo} /><InvoiceDocumentHeading document={row} />{presentation.projectName && <h3>{row.projectName}</h3>}<div className="invoice-readonly-table"><table><thead><tr><th scope="col">{t({ key: "invoice.items" })}</th>{!presentation.hideUnits && <th scope="col">{t({ key: "invoice.quantity" })}</th>}<th scope="col">{t({ key: "invoice.price" })}</th><th scope="col">{t({ key: "invoice.totalHead" })}</th></tr></thead><tbody>{row.content.items.map((item, index) => <tr key={item.id} data-item-id={item.id}><td>{item.name}{item.description && <p className="invoice-preserve-lines">{item.description}</p>}</td>{!presentation.hideUnits && <td>{item.quantity}</td>}<td>{presentation.preciseRate ? formatNumber(locale, Number(item.price), { style: "currency", currency: row.currency, minimumFractionDigits: 3, maximumFractionDigits: 3 }) : money(Math.round(Number(item.price) * 100))}{!presentation.hideUnits && item.unit !== "fixed" && ` ${t({ key: units[item.unit] })}`}</td><td>{money(totals.amounts[index]!)}</td></tr>)}</tbody></table></div>{!row.content.items.length && <p>{t({ key: "invoice.emptyItems" })}</p>}<div className="invoice-readonly-totals"><p>{t({ key: "invoice.subtotal" })} <span>{money(totals.subtotal)}</span></p>{!!totals.discount && <p>{t({ key: "invoice.discount" })} ({row.content.discount}%) <span>−{money(totals.discount)}</span></p>}{!!totals.tax && <p>{t({ key: "invoice.tax" })} ({row.content.tax}%) <span>{money(totals.tax)}</span></p>}<p><strong>{t({ key: "invoice.totalAmount" })}</strong><strong>{money(row.totalMinor)} {row.currency}</strong></p>{row.paidMinor > 0 && <><p>{t({ key: "invoice.paid" })} <span>{money(row.paidMinor)}</span></p><p>{t({ key: "invoice.balance" })} <span>{money(row.totalMinor - row.paidMinor)}</span></p>{row.status === "Paid" && <p className="invoice-paid-stamp">{t({ key: "invoice.paid" })}</p>}</>}</div>
    {row.taxId && <section><small>{t({ key: "invoice.taxNotice" })}</small><p>{row.taxId}</p></section>}{row.note && <section><small>{t({ key: "invoice.notes" })}</small><p className="invoice-preserve-lines">{row.note}</p></section>}
    {presentation.timesheet && timesheetRange && <section><small>{t({ key: "invoice.timesheets" })}</small>{onTimesheet ? <button type="button" className="invoice-timesheet-link" data-panel-trigger="timesheet" onClick={onTimesheet}>{timesheetRange}</button> : <p>{t({ key: "invoice.previewSavedTimeCount", values: { project: row.projectName, count: entries.length } })}</p>}</section>}
    {!!row.content.attachments.length && <section><small>{t({ key: "invoice.attachments" })}</small>{row.content.attachments.map(file => <p data-file-id={file.id} key={file.id}>{file.name}</p>)}{presentation.lockAttachments && row.paidMinor < row.totalMinor && <p>{t({ key: "invoice.lockedFiles" })}</p>}</section>}
    <section><small>{t({ key: "invoice.payment" })}</small><p>{t({ key: "invoice.contact", values: { name: row.senderEmail || row.senderName } })}</p></section></article>;
}
