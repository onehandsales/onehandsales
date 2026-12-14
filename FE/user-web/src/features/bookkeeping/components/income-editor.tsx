import { ledgerError } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useId } from "react";
import { useIncomeDraft } from "../hooks/use-income-draft";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { ledgerCurrencies } from "../model/bookkeeping-values";
import { IncomeDatePicker } from "./income-date-picker";
// 기능 : 원본 수입 입력 배치를 표시하고 세전·세후 선택을 금액 계산과 분리한다.
export function IncomeEditor({ scope, onSaved, onClose }: { scope: PreviewScope; onSaved(row: LedgerIncome): void; onClose(): void }) {
  const { t, locale } = useLocale();
  const form = useIncomeDraft(scope, onSaved, onClose); const d = form.draft; const errorId = useId();
  // 기능 : 첫 오류를 해당 입력의 접근성 설명과 연결한다.
  function field(key: keyof typeof d) { return { "data-income-field": key, "aria-invalid": form.invalid === key || undefined, "aria-describedby": form.invalid === key ? errorId : undefined }; }
  return <Dialog title={t({ key: "ledger.addNewIncome" })} className="ledger-income-dialog" onClose={form.close}><form ref={form.element} onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}>
    {form.mutation.error && <p id={errorId} role="alert" className="ledger-form-error">{ledgerError(locale, form.mutation.error)}</p>}
    <fieldset disabled={form.locked || form.mutation.pending}><div className="ledger-income-kind" role="group" aria-label={t({ key: "ledger.incomeTaxLabel" })}>{(["pre", "after"] as const).map(tax => <button key={tax} type="button" {...(tax === "pre" ? field("tax") : {})} aria-pressed={tax === d.tax} onClick={() => form.change({ tax })}>{tax === "pre" ? t({ key: "ledger.selectPreTax" }) : t({ key: "ledger.selectAfterTax" })}</button>)}</div><div className="ledger-income-fields"><div><label>{t({ key: "ledger.name" })}<input aria-label={t({ key: "ledger.incomeName" })} {...field("name")} placeholder={t({ key: "ledger.incomeExample" })} maxLength={200} value={d.name} onChange={event => form.change({ name: event.target.value })} /></label><div className="ledger-income-money"><label>{t({ key: "ledger.amount" })}<input aria-label={t({ key: "ledger.incomeAmount" })} {...field("amount")} inputMode="decimal" placeholder="200.00" value={d.amount} onChange={event => form.change({ amount: event.target.value })} /></label><label><span className="sr-only">{t({ key: "ledger.currency" })}</span><select aria-label={t({ key: "ledger.incomeCurrency" })} {...field("currency")} value={d.currency} onChange={event => form.change({ currency: event.target.value as typeof d.currency })}>{ledgerCurrencies.map(currency => <option key={currency}>{currency}</option>)}</select></label></div><IncomeDatePicker canEdit={form.canEdit} invalid={form.invalid === "day"} errorId={errorId} value={d.day} onChange={day => form.change({ day })} /></div><aside><p>{t({ key: "ledger.preTaxHelp" })}</p><p>{t({ key: "ledger.afterTaxHelp" })}</p></aside></div></fieldset>
    <footer><button type="button" onClick={form.close}>{t({ key: "ledger.cancel" })}</button><button className="ledger-primary" aria-describedby={form.mutation.error ? errorId : undefined} disabled={form.mutation.pending} type="submit">{form.mutation.pending ? t({ key: "ledger.saving" }) : form.locked ? t({ key: "ledger.retryIncome" }) : t({ key: "ledger.saveIncome" })}</button></footer></form></Dialog>;
}
