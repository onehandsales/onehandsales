import { useRef, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useLocale } from "@/lib/i18n/use-locale";
import { useObjectUrl } from "@/lib/use-object-url";
import { invoiceLogoTypes, useInvoiceGenerator } from "../hooks/use-invoice-generator";
import { InvoiceHandoffSummary } from "./invoice-handoff-summary";
import { InvoiceItems } from "./invoice-items";
import { formatInvoiceAmount, invoiceCurrencies, invoiceDefaultDiscount, invoiceDefaultTax, invoiceMaxLines } from "../model/invoice-draft";

const parties = [
  { group: "sender", name: "senderName", address: "senderAddress", id: "invoice-sender" },
  { group: "recipient", name: "clientName", address: "clientAddress", id: "invoice-client" },
] as const;
const rates = [
  { id: "invoice-discount-rate", field: "discountRate", label: "discountInput", fallback: invoiceDefaultDiscount },
  { id: "invoice-tax-rate", field: "taxRate", label: "taxInput", fallback: invoiceDefaultTax },
] as const;

// 기능 : 공개 청구 내용을 입력하고 같은 초안을 미리보기와 가입에서 검토한다.
export function InvoiceGenerator() {
  const { t } = useLocale();
  const form = useInvoiceGenerator();
  const { draft, totals, issues } = form;
  const formRef = useRef<HTMLFormElement>(null);
  const logoUrl = useObjectUrl(draft.logo ?? null);
  const hasNumbers = draft.items.some(item => item.quantity || item.unitPrice);
  const invalidDate = issues.some(issue => issue.field === "dueDate");
  const missingItems = issues.some(issue => issue.field === "items");

  // 기능 : 실제 파일을 고른 경우만 읽고 같은 파일을 다시 선택할 수 있게 입력을 비운다.
  function selectLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void form.changeLogo(file);
  }


  // 기능 : 편집 전의 0과 입력 후의 소수 두 자리 금액을 구분한다.
  function amount(value: bigint) { return hasNumbers ? formatInvoiceAmount(value) : "0"; }

  return <div className="invoice-generator-page">
    <form className="invoice-generator" id="draft" aria-labelledby="invoice-title" ref={formRef} noValidate onSubmit={form.submit}
      onCompositionStart={() => { form.composing.current = true; }} onCompositionEnd={() => { form.composing.current = false; }}
      onKeyDown={event => { if (event.key === "Enter" && (form.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
      <header className="invoice-generator-lead">
        <h1 id="invoice-title">{t({ key: "publicInvoice.title" })}</h1>
        <p>{t({ key: "publicInvoice.intro" })}</p>
      </header>
      <div className="invoice-generator-parties">
        {parties.map(({ group, name, address, id }) => <fieldset className="invoice-party" key={group}>
          <legend>{t({ key: `publicInvoice.${group}` })}</legend>
          <label htmlFor={`${id}-name`}>{t({ key: `publicInvoice.${name}` })}</label>
          <input id={`${id}-name`} value={draft[name] ?? ""} maxLength={200}
            onChange={event => form.changeField(name, event.currentTarget.value)} autoComplete="off" />
          <label htmlFor={`${id}-address`}>{t({ key: `publicInvoice.${address}` })}</label>
          <textarea id={`${id}-address`} rows={3} maxLength={2000} value={draft[address] ?? ""}
            onChange={event => form.changeField(address, event.currentTarget.value)} />
        </fieldset>)}
      </div>
      <div className="invoice-options">
        <div className="invoice-logo">
          <label htmlFor="invoice-logo">{t({ key: "publicInvoice.logo" })}</label>
          <div className="invoice-logo-control">
            <input type="file" id="invoice-logo" accept={invoiceLogoTypes.join(",")} aria-label={t({ key: "publicInvoice.chooseLogo" })}
              aria-invalid={Boolean(form.logoError)}
              aria-describedby={form.logoError ? "invoice-logo-note invoice-logo-error" : "invoice-logo-note"}
              onChange={selectLogo} />
            <span aria-hidden="true">{t({ key: "publicInvoice.chooseLogo" })}</span>
          </div>
          <small id="invoice-logo-note">{t({ key: "publicInvoice.logoNote" })}</small>
          {form.readingLogo && <span role="status">{t({ key: "publicInvoice.logoLoading" })}</span>}
          {form.logoError && <p className="invoice-errors" role="alert" id="invoice-logo-error">{t({ key: `publicInvoice.${form.logoError}` })}</p>}
          {logoUrl && <div className="invoice-logo-file">
            <img src={logoUrl} alt={t({ key: "publicInvoice.logoImage" })} />
            <span>{draft.logo?.name}</span>
            <Button variant="quiet" onClick={() => void form.changeLogo()}>{t({ key: "publicInvoice.logoRemove" })}</Button>
          </div>}
        </div>
        <label htmlFor="dueDate">{t({ key: "publicInvoice.due" })}
          <input id="dueDate" type="date" min="1900-01-01" max="9999-12-31" value={draft.dueDate}
            onChange={event => form.changeField("dueDate", event.currentTarget.value, "dueDate")}
            aria-invalid={invalidDate} aria-describedby={invalidDate ? "invoice-error-dueDate" : undefined} />
        </label>
        <label htmlFor="invoice-currency">{t({ key: "publicInvoice.currency" })}
          <select id="invoice-currency" value={draft.currency ?? ""} onChange={event => form.changeField("currency", event.currentTarget.value)}>
            <option value="">{t({ key: "publicInvoice.currencyNone" })}</option>
            {invoiceCurrencies.map(currency => <option key={currency}>{currency}</option>)}
          </select>
        </label>
      </div>
      <section className="invoice-line-section" aria-labelledby="invoice-items-title">
        <h2 id="invoice-items-title">{t({ key: "publicInvoice.items" })}</h2>
        <table className="invoice-generator-table" aria-labelledby="invoice-items-title">
          <InvoiceItems items={draft.items} totals={totals.lines} issues={issues} onChange={form.changeLine} onRemove={form.removeLine} />
        </table>
        <Button id="invoice-add-item" variant="secondary" aria-describedby={missingItems ? "invoice-error-items" : undefined} disabled={draft.items.length >= invoiceMaxLines} onClick={form.addLine}>{t({ key: "publicInvoice.add" })}</Button>
      </section>
      <div className="invoice-settlement">
        <div className="invoice-rates">{rates.map(({ id, field, label, fallback }) => {
          const invalid = issues.some(issue => issue.field === id);
          return <label key={id} htmlFor={id}>{t({ key: `publicInvoice.${label}` })}
            <input type="number" id={id} min="0" max="100" step="0.01" value={draft[field] ?? fallback}
              onChange={event => form.changeField(field, event.currentTarget.value, id)}
              aria-invalid={invalid} aria-describedby={invalid ? `invoice-error-${id}` : undefined} />
          </label>;
        })}</div>
        <dl className="invoice-totals">
          <dt>{t({ key: "publicInvoice.subtotal" })}</dt><dd data-testid="invoice-subtotal">{amount(totals.subtotal)}</dd>
          <dt>{t({ key: "publicInvoice.discount" })}</dt><dd data-testid="invoice-discount">{amount(totals.discount)}</dd>
          <dt>{t({ key: "publicInvoice.tax" })}</dt><dd data-testid="invoice-tax">{amount(totals.tax)}</dd>
          <dt className="invoice-total-label">{t({ key: "publicInvoice.total" })} {draft.currency && <small>{draft.currency}</small>}</dt>
          <dd className="invoice-grand-total" data-testid="invoice-total">{amount(totals.total)}</dd>
        </dl>
      </div>
      {issues.length > 0 && <ul id="invoice-issues" className="invoice-errors" role="alert">{issues.map(issue =>
        <li key={issue.field} id={`invoice-error-${issue.field}`}>{t({ key: `publicInvoice.${issue.code}` })}</li>
      )}</ul>}
      {form.failure && <p className="invoice-errors" role="alert">{t({ key: "publicInvoice.failure" })}</p>}
      {form.pending && <div className="invoice-pending">
        <span role="status">{t({ key: "publicInvoice.preparing" })}</span>
        <Button id="invoice-cancel-handoff" variant="quiet" onClick={form.cancelHandoff}>{t({ key: "common.cancel" })}</Button>
      </div>}
      <div className="invoice-submit">
        <p id="invoice-download-note">{t({ key: "publicInvoice.downloadNote" })}</p>
        <Button id="invoice-preview" variant="secondary" disabled={form.pending || form.readingLogo}
          onClick={() => { if (formRef.current) form.openPreview(formRef.current); }}>{t({ key: "publicInvoice.preview" })}</Button>
        <Button id="invoice-download" type="submit" className="invoice-download" aria-describedby="invoice-download-note"
          disabled={form.readingLogo} pending={form.pending} pendingLabel={{ key: "publicInvoice.pending" }}>{t({ key: "publicInvoice.download" })}</Button>
      </div>
    </form>
    {form.preview && <Dialog title={t({ key: "publicInvoice.previewTitle" })} onClose={form.closePreview}
      footer={<Button variant="secondary" onClick={form.closePreview}>{t({ key: "publicInvoice.continueEditing" })}</Button>}>
      <InvoiceHandoffSummary invoice={form.preview} preview />
    </Dialog>}
  </div>;
}
