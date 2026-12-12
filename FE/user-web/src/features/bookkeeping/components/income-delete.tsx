import { ledgerError } from "../model/ledger-presentation";
import { displayLedgerMoney } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useId } from "react";
import { useIncomeDelete } from "../hooks/use-income-delete";
import type { LedgerIncome } from "../model/bookkeeping-types";
// 기능 : 원본에 미수록된 삭제 확인을 명시적인 로컬 목 단계로 제공한다.
export function IncomeDelete({ scope, row, onDeleted, onClose }: { scope: PreviewScope; row: LedgerIncome; onDeleted(id: string): void; onClose(): void }) {
  const { t, locale } = useLocale();
  const form = useIncomeDelete(scope, row, onDeleted, onClose); const errorId = useId();
  return <Dialog className="ledger-income-delete" title={t({ key: "ledger.deleteIncome" })} onClose={form.close}><form onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}><p>{t({ key: "ledger.deleteIncomeItem", values: { name: row.name, amount: displayLedgerMoney(locale, row.amountMinor, row.currency) } })}</p><p>{t({ key: "ledger.deleteIncomeHelp" })}</p>{form.mutation.error && <p id={errorId} role="alert">{ledgerError(locale, form.mutation.error)}</p>}<footer><button type="button" onClick={form.close}>{t({ key: "ledger.cancel" })}</button><button className="ledger-delete" type="submit" aria-describedby={form.mutation.error ? errorId : undefined} disabled={form.mutation.pending}>{form.mutation.pending ? t({ key: "ledger.deleting" }) : t({ key: "ledger.confirmIncomeDelete" })}</button></footer></form></Dialog>;
}
