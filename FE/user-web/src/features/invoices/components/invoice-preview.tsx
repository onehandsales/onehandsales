import { FileImage } from "lucide-react";
import { formatDateOnly, formatNumber } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import type { InvoicePresentation } from "../model/invoice-types";
import { invoiceMoney } from "../model/invoice-values";

const sampleEmail = "joe@example.test";
const sampleTotal = 100_000;

// 기능 : 설정 초안을 예시 문서에 표시하고 청구서 저장과 금액 계산은 호출하지 않는다.
export function InvoicePreview({ value }: { value: InvoicePresentation }) {
  const { t, locale } = useLocale();
  const foundation = value.layout === "Foundation";
  const total = invoiceMoney(sampleTotal);
  const rate = formatNumber(locale, sampleTotal / 100, { style: "currency", currency: "USD", minimumFractionDigits: value.preciseRate ? 3 : 2 });
  return <article className={`invoice-demo invoice-demo-${value.layout.toLowerCase()}`} aria-label={t({ key: "invoice.layoutPreview" })}>
    <header><span className="invoice-demo-logo">Joe Studio</span>
      <h2>{foundation ? t({ key: "projectDetail.invoiceNumber", values: { number: "1002" } }) : t({ key: "invoice.demoTitle" })}</h2>
    </header>
    <div className="invoice-demo-parties">
      <div><small>{t({ key: "invoice.from" })}</small><p>Joe Doe<br />Joe Studio<br />123 Main Street<br />Springfield, 123456<br />United States<br />{sampleEmail}</p></div>
      <div><small>{t({ key: "invoice.to" })}</small><p>Demo Company<br />client@example.test</p></div>
      <div className="invoice-demo-dates">
        {!foundation && <p>{t({ key: "projectDetail.invoiceNumber", values: { number: "1002" } })}</p>}
        <p>{t({ key: "invoice.issued" })}<br /><b>{formatDateOnly(locale, "2024-02-07", { dateStyle: "long" })}</b></p>
        <p>{t({ key: "invoice.due" })}<br /><b>{t({ key: "invoice.uponReceipt" })}</b></p>
      </div>
    </div>
    {value.projectName && <h3>Demo Project</h3>}
    <table><thead><tr><th scope="col">{t({ key: "invoice.items" })}</th>
      {!value.hideUnits && <th scope="col">{t({ key: "invoice.quantity" })}</th>}
      <th scope="col">{t({ key: "invoice.price" })}</th><th scope="col">{t({ key: "invoice.totalHead" })}</th>
    </tr></thead><tbody><tr>
      <td>{t({ key: "invoice.demoItem" })}<br /><span>{t({ key: "invoice.demoDescription" })}</span></td>
      {!value.hideUnits && <td>1</td>}<td>{rate}</td><td>{total}</td>
    </tr></tbody></table>
    <div className="invoice-demo-total">
      <p>{t({ key: "invoice.subtotal" })} <b>{total}</b></p>
      <p>{t({ key: "invoice.total" })} <b>{total} USD</b></p>
    </div>
    <section><h4>{t({ key: "invoice.payment" })}</h4><p>{t({ key: "invoice.demoPayment", values: { email: sampleEmail } })}</p></section>
    <section><h4>{t({ key: "invoice.attachments" })}</h4><span><FileImage size={18} aria-hidden="true" /> demo-filename.png</span>
      {value.lockAttachments && <p>{t({ key: "invoice.lockedFiles" })}</p>}
    </section>
  </article>;
}
