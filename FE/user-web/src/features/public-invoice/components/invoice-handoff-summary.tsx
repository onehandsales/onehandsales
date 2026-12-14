import { useLocale } from "@/lib/i18n/use-locale";
import { useObjectUrl } from "@/lib/use-object-url";
import { calculateInvoice, formatInvoiceAmount, invoiceDefaultDiscount, invoiceDefaultTax } from "../model/invoice-draft";
import type { InvoiceDraft } from "../model/invoice-draft";

// 기능 : 미리보기와 가입 인계에서 복제한 초안의 같은 입력과 계산을 표시한다.
export function InvoiceHandoffSummary({ invoice, preview = false }: { invoice: InvoiceDraft; preview?: boolean }) {
  const { t } = useLocale();
  const totals = calculateInvoice(invoice);
  const logoUrl = useObjectUrl(invoice.logo ?? null);
  const unspecified = t({ key: "publicInvoice.unspecified" });

  return <section className="invoice-handoff-summary">
    {!preview && <h2>{t({ key: "publicInvoice.draft" })}</h2>}
    {logoUrl && <img className="invoice-summary-logo" src={logoUrl} alt={t({ key: "publicInvoice.logoImage" })} />}
    <dl className="invoice-summary-parties">
      <dt>{t({ key: "publicInvoice.sender" })}</dt><dd>{invoice.senderName || unspecified}{invoice.senderAddress && <><br />{invoice.senderAddress}</>}</dd>
      <dt>{t({ key: "publicInvoice.recipient" })}</dt><dd>{invoice.clientName || unspecified}{invoice.clientAddress && <><br />{invoice.clientAddress}</>}</dd>
      <dt>{t({ key: "publicInvoice.due" })}</dt><dd><time dateTime={invoice.dueDate}>{invoice.dueDate}</time></dd>
    </dl>
    <ul>{invoice.items.map(line => <li key={line.id}>{line.description} · {line.quantity} × {line.unitPrice}</li>)}</ul>
    <dl className="invoice-totals">
      <dt>{t({ key: "publicInvoice.subtotal" })}</dt><dd>{formatInvoiceAmount(totals.subtotal)}</dd>
      <dt>{t({ key: "publicInvoice.discount" })} ({invoice.discountRate ?? invoiceDefaultDiscount}%)</dt><dd>{formatInvoiceAmount(totals.discount)}</dd>
      <dt>{t({ key: "publicInvoice.tax" })} ({invoice.taxRate ?? invoiceDefaultTax}%)</dt><dd>{formatInvoiceAmount(totals.tax)}</dd>
      <dt className="invoice-total-label">{t({ key: "publicInvoice.total" })}</dt>
      <dd className="invoice-grand-total">{formatInvoiceAmount(totals.total)}{invoice.currency && ` ${invoice.currency}`}</dd>
    </dl>
    {!preview && <p>{t({ key: "publicInvoice.ready" })}</p>}
  </section>;
}
