import { useId } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { useIncomeDelete } from "../hooks/use-income-delete";
import { ledgerMoney } from "../model/bookkeeping-values";
// 기능 : 원본에 미수록된 삭제 확인을 명시적인 로컬 목 단계로 제공한다.
export function IncomeDelete({ scope, row, onDeleted, onClose }: { scope: PreviewScope; row: LedgerIncome; onDeleted(id: string): void; onClose(): void }) {
  const form = useIncomeDelete(scope, row, onDeleted, onClose); const errorId = useId();
  return <Dialog className="ledger-income-delete" title="Delete Income" onClose={form.close}><form onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}><p>Delete {row.name} · {ledgerMoney(row.amountMinor, row.currency)}?</p><p>This local confirmation removes only this manual income. It does not reverse an invoice payment.</p>{form.mutation.error && <p id={errorId} role="alert">{form.mutation.error}</p>}<footer><button type="button" onClick={form.close}>Cancel</button><button className="ledger-delete" type="submit" aria-describedby={form.mutation.error ? errorId : undefined} disabled={form.mutation.pending}>{form.mutation.pending ? "Deleting…" : "Confirm Delete Income"}</button></footer></form></Dialog>;
}
