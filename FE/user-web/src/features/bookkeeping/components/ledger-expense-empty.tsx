import { useLocale } from "@/lib/i18n/use-locale";
import type { MouseEvent } from "react";
import { Link, type To } from "react-router-dom";
// 기능 : 전체 비용 없음 안내에서 수동 등록과 은행 소개 링크를 분리하고 조회 문맥을 유지한다.
export function LedgerExpenseEmpty({ onCreate, disabled, bankTarget, returnState, onBankEnter }: { onCreate(): void; onBankEnter(): boolean; disabled: boolean; bankTarget: To; returnState: unknown }) {
  const { t } = useLocale();
  // 기능 : 이전 빈 안내의 은행 링크는 새 방문의 주소를 바꾸지 않는다.
  function enterBank(event: MouseEvent<HTMLAnchorElement>) { if (!onBankEnter()) event.preventDefault(); }
  return <section className="ledger-expense-empty"><div><h2>{t({ key: "ledger.expenseTracking" })}</h2><p>{t({ key: "ledger.expensesHelp" })}</p><Link className="ledger-primary" data-bank-entry="empty" onClick={enterBank} to={bankTarget} state={returnState}>{t({ key: "ledger.connectBank" })}</Link><button className="ledger-primary" disabled={disabled} onClick={onCreate}>{t({ key: "ledger.manualExpense" })}</button><small className="ledger-bank-support"><Link to="/support">{t({ key: "ledger.support" })}</Link></small></div></section>;
}
