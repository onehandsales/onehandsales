import { useId } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { useIncomeDraft } from "../hooks/use-income-draft";
import { ledgerCurrencies } from "../model/bookkeeping-values";
import { IncomeDatePicker } from "./income-date-picker";
// 기능 : 원본 수입 입력 배치를 표시하고 세전·세후 선택을 금액 계산과 분리한다.
export function IncomeEditor({ scope, onSaved, onClose }: { scope: PreviewScope; onSaved(row: LedgerIncome): void; onClose(): void }) {
  const form = useIncomeDraft(scope, onSaved, onClose); const d = form.draft; const errorId = useId();
  // 기능 : 첫 오류를 해당 입력의 접근성 설명과 연결한다.
  function field(key: keyof typeof d) { return { "data-income-field": key, "aria-invalid": form.invalid === key || undefined, "aria-describedby": form.invalid === key ? errorId : undefined }; }
  return <Dialog title="Add New Income" className="ledger-income-dialog" onClose={form.close}><form ref={form.element} onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}>
    {form.mutation.error && <p id={errorId} role="alert" className="ledger-form-error">{form.mutation.error}</p>}
    <fieldset disabled={form.locked || form.mutation.pending}><div className="ledger-income-kind" role="group" aria-label="Income tax label">{(["pre", "after"] as const).map(tax => <button key={tax} type="button" {...(tax === "pre" ? field("tax") : {})} aria-pressed={tax === d.tax} onClick={() => form.change({ tax })}>{tax === "pre" ? "Pre Tax" : "After Tax"}</button>)}</div><div className="ledger-income-fields"><div><label>Name<input aria-label="Income name" {...field("name")} placeholder="Payout from Upwork, TopTal, etc..." maxLength={200} value={d.name} onChange={event => form.change({ name: event.target.value })} /></label><div className="ledger-income-money"><label>Amount<input aria-label="Income amount" {...field("amount")} inputMode="decimal" placeholder="200.00" value={d.amount} onChange={event => form.change({ amount: event.target.value })} /></label><label><span className="sr-only">Currency</span><select aria-label="Income currency" {...field("currency")} value={d.currency} onChange={event => form.change({ currency: event.target.value as typeof d.currency })}>{ledgerCurrencies.map(currency => <option key={currency}>{currency}</option>)}</select></label></div><IncomeDatePicker canEdit={form.canEdit} invalid={form.invalid === "day"} errorId={errorId} value={d.day} onChange={day => form.change({ day })} /></div><aside><p><strong>Pre-tax income</strong> means that your taxes are not withheld. Typically, this includes any self-employed or 1099 income.</p><p><strong>After-tax income</strong> means that your taxes have been withheld. Typically, this includes salaried or W9 income.</p><small>This preview stores a tax label only. No tax calculation or external payment.</small></aside></div></fieldset>
    <footer><button type="button" onClick={form.close}>Cancel</button><button className="ledger-primary" aria-describedby={form.mutation.error ? errorId : undefined} disabled={form.mutation.pending} type="submit">{form.mutation.pending ? "Saving…" : form.locked ? "Retry Save Income" : "Save Income"}</button></footer></form></Dialog>;
}
