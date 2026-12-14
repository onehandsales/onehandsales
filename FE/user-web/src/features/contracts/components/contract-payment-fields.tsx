import { formatDateOnly, formatMoney } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import type { ContractPaymentDraft } from "../model/contract-types";

type Props = { draft: ContractPaymentDraft; onChange(update: (value: ContractPaymentDraft) => ContractPaymentDraft): void };

// 기능 : 지급 금액, 청구 기준, 계약 기간을 입력값의 의미에 맞춰 묶는다.
export function ContractPaymentFields({ draft, onChange }: Props) {
  const { t } = useLocale();

  // 기능 : 지급 입력 하나만 교체하고 나머지 종속 입력을 보존한다.
  function change<K extends keyof ContractPaymentDraft>(key: K, value: ContractPaymentDraft[K]) {
    onChange(current => ({ ...current, [key]: value }));
  }

  return <div className="contract-field-grid">
    <label>{t({ key: "contract.method" })}<select name="Contract payment method" value={draft.method}
      onChange={event => change("method", event.target.value)}><option value="hourly">{t({ key: "contract.hourly" })}</option></select></label>
    <label>{t({ key: "contract.currency" })}<select name="Contract currency" value={draft.currency}
      onChange={event => change("currency", event.target.value)}><option>USD</option></select></label>
    {([
      ["rate", "contract.rate", "Contract hourly rate", "decimal"],
      ["deposit", "contract.deposit", "Contract deposit", "decimal"],
      ["days", "contract.days", "Contract payment days", "numeric"],
      ["lateFee", "contract.lateFee", "Contract late fee", "decimal"],
    ] as const).map(([field, key, name, mode]) => <label key={field}>{t({ key })}
      <input name={name} inputMode={mode} value={draft[field]} onChange={event => change(field, event.target.value)} />
    </label>)}
    <label className="contract-toggle">{t({ key: "contract.invoiceWhen" })}<select name="Contract invoice timing" value={draft.invoiceWhen}
      onChange={event => change("invoiceWhen", event.target.value)}><option value="end">{t({ key: "contract.atEnd" })}</option></select></label>
    {([["start", "Contract start date"], ["end", "Contract end date"]] as const).map(([field, name]) =>
      <label key={field}>{t({ key: `contract.${field}` })}<input name={name} type="date" min="1900-01-01" max="9998-12-31"
        value={draft[field]} onChange={event => change(field, event.target.value)} /></label>)}
    <p className="contract-toggle contract-payment-hint">{t({ key: "contract.earlyEnd" })}</p>
  </div>;
}

// 기능 : 청구 예정일과 요율을 확인하고 목 계약의 발송 일정 선택을 보존한다.
export function ContractInvoiceFields({ draft, onChange }: Props) {
  const { t, locale } = useLocale();
  return <div className="contract-invoice-fields">
    <p>{t({ key: "contract.scheduleHint" })}</p>
    <div className="contract-invoice-planned">
      <strong>{t({ key: "contract.hourly" })}</strong>
      <span>{t({ key: "contract.planned", values: { date: formatDateOnly(locale, draft.end), money: formatMoney(locale, Number(draft.rate), draft.currency) } })}</span>
    </div>
    <label className="contract-toggle">
      <input role="switch" type="checkbox" checked={draft.autoSend}
        onChange={event => { const autoSend = event.target.checked; onChange(current => ({ ...current, autoSend })); }} />
      {t({ key: "contract.schedule" })}
    </label>
  </div>;
}
