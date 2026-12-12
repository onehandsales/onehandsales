import { ledgerError } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { useId } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { ExpenseTarget, LedgerCategory, LedgerExpense } from "../model/bookkeeping-types";
import { useBulkExpenseDraft } from "../hooks/use-bulk-expense-draft";
// 기능 : 선택 개수·혼합 상태·새 분류 초안을 보여주며 저장은 고정 의도 hook에 위임한다.
export function BulkExpenseEditor({ scope, targets, rows, categories, onSaved, onClose }: { scope: PreviewScope; targets: ExpenseTarget[]; rows: LedgerExpense[]; categories: LedgerCategory[]; onSaved(count: number): void; onClose(): void }) {
  const { t, locale } = useLocale();
  const form = useBulkExpenseDraft(scope, targets, onSaved, onClose); const errorId = useId(); const selected = rows.filter(row => targets.some(target => target.id === row.id)); const mixed = new Set(selected.map(row => row.categoryId)).size > 1;
  return <Dialog title={t({ key: "ledger.bulkTitle", values: { count: targets.length } })} onClose={form.close} className="ledger-bulk-dialog"><form onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}>
    <fieldset disabled={form.mutation.pending || form.locked}><div className="ledger-bulk-kind" role="group" aria-label={t({ key: "ledger.bulkType" })}>{[false, true].map(value => <button type="button" key={String(value)} aria-pressed={form.personal === value} onClick={() => form.changeKind(value)}>{value ? t({ key: "ledger.personal" }) : t({ key: "ledger.business" })}</button>)}</div><label>{t({ key: "ledger.category" })}<select ref={form.categoryInput} aria-invalid={form.invalid || undefined} aria-describedby={form.invalid ? errorId : undefined} aria-label={t({ key: "ledger.bulkCategory" })} value={form.personal ? "personal" : form.category} disabled={form.personal} onChange={event => form.changeCategory(event.target.value)}>{form.personal ? <option value="personal">{t({ key: "ledger.personal" })}</option> : <><option value="">{t({ key: "ledger.select" })}</option><option value="__clear">{t({ key: "ledger.clearCategory" })}</option>{categories.filter(row => row.group !== "PERSONAL").map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</>}</select></label>{mixed && <small>{t({ key: "ledger.mixed" })}</small>}</fieldset>
    {form.mutation.error && <p id={errorId} role="alert">{ledgerError(locale, form.mutation.error)}</p>}<footer><button type="button" onClick={form.close}>{t({ key: "ledger.cancel" })}</button><button type="submit" className="ledger-primary" disabled={form.mutation.pending}>{form.mutation.pending ? t({ key: "ledger.updating" }) : form.locked ? t({ key: "ledger.retryBulk" }) : t({ key: "ledger.updateBulk" })}</button></footer>
  </form></Dialog>;
}
