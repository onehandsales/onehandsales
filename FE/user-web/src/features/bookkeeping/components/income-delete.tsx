import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { useIncomeDelete } from "../hooks/use-income-delete";
import { ledgerMoney } from "../model/bookkeeping-values";
// 기능 : 원본에 미수록된 삭제 확인을 명시적인 로컬 목 단계로 제공한다.
export function IncomeDelete({ scope, row, onDeleted, onClose }: { scope: PreviewScope; row: LedgerIncome; onDeleted(id: string): void; onClose(): void }) {
  const form = useIncomeDelete(scope, row, onDeleted, onClose);
  return <Dialog title="Delete Income" onClose={form.close}><form onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={() => { form.composing.current = true; }} onCompositionEnd={() => { form.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (form.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}><p>Delete {row.name} · {ledgerMoney(row.amountMinor, row.currency)}?</p><p>This local confirmation removes only this manual income. It does not reverse an invoice payment.</p>{form.mutation.error && <p role="alert">{form.mutation.error}</p>}<footer><button type="button" onClick={form.close}>Cancel</button><button className="ledger-delete" type="submit" disabled={form.mutation.pending}>{form.mutation.pending ? "Deleting…" : "Confirm Delete Income"}</button></footer></form></Dialog>;
}
