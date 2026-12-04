import { useId } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { ExpenseTarget, LedgerCategory, LedgerExpense } from "../model/bookkeeping-types";
import { useBulkExpenseDraft } from "../hooks/use-bulk-expense-draft";
// 기능 : 선택 개수·혼합 상태·새 분류 초안을 보여주며 저장은 고정 의도 hook에 위임한다.
export function BulkExpenseEditor({ scope, targets, rows, categories, onSaved, onClose }: { scope: PreviewScope; targets: ExpenseTarget[]; rows: LedgerExpense[]; categories: LedgerCategory[]; onSaved(count: number): void; onClose(): void }) {
  const form = useBulkExpenseDraft(scope, targets, onSaved, onClose); const errorId = useId(); const selected = rows.filter(row => targets.some(target => target.id === row.id)); const mixed = new Set(selected.map(row => row.categoryId)).size > 1;
  return <Dialog title={`Bulk Edit ${targets.length} Expenses`} onClose={form.close} className="ledger-bulk-dialog"><form onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}>
    <fieldset disabled={form.mutation.pending || form.locked}><div className="ledger-bulk-kind" role="group" aria-label="Bulk expense type">{[false, true].map(value => <button type="button" key={String(value)} aria-pressed={form.personal === value} onClick={() => form.changeKind(value)}>{value ? "Personal" : "Business"}</button>)}</div><label>Category<select ref={form.categoryInput} aria-invalid={form.invalid || undefined} aria-describedby={form.invalid ? errorId : undefined} aria-label="Bulk category" value={form.personal ? "personal" : form.category} disabled={form.personal} onChange={event => form.changeCategory(event.target.value)}>{form.personal ? <option value="personal">Personal</option> : <><option value="">Select...</option><option value="__clear">Uncategorized — clear category</option>{categories.filter(row => row.group !== "PERSONAL").map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</>}</select></label>{mixed && <small>Current categories: mixed. Unchanged until Update Category.</small>}</fieldset>
    {form.mutation.error && <p id={errorId} role="alert">{form.mutation.error}</p>}<button type="submit" className="ledger-primary" disabled={form.mutation.pending}>{form.mutation.pending ? "Updating…" : form.locked ? "Retry Update Category" : "Update Category"}</button>
  </form></Dialog>;
}
