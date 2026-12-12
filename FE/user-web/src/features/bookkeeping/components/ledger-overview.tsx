import { useLocale } from "@/lib/i18n/use-locale";
import type { LedgerData, LedgerPeriod } from "../model/bookkeeping-types";
import { ledgerOverview } from "../model/ledger-overview";
import { displayLedgerMoney } from "../model/ledger-presentation";
import { LedgerExpenseBreakdown } from "./ledger-expense-breakdown";
import { LedgerOverviewReports } from "./ledger-overview-reports";
import { LedgerSummaryChart } from "./ledger-summary-chart";

type Props = {
  data: LedgerData;
  period: LedgerPeriod;
  onExpenses(): void;
  onCategories(): void;
  onIncome(): void;
  onAddIncome(): void;
  onAddExpense(): void;
  onExport(): boolean;
  pending: boolean;
  editable: boolean;
  isCurrent(): boolean;
};

// 기능 : 기간과 통화가 확정된 장부 합계를 먼저 보여 주고 세부 내역과 거래 작성으로 연결한다.
export function LedgerOverview({ data, period, onExpenses, onCategories, onIncome, onAddIncome, onAddExpense, onExport, pending, editable, isCurrent }: Props) {
  const { t, locale } = useLocale();
  const totals = ledgerOverview(data, period);
  const summary = [
    ["ledger.paidBeforeFees", totals.paidMinor],
    ["ledger.otherIncome", totals.manualMinor],
    ["ledger.expenses", totals.expenseMinor],
    ["ledger.profit", totals.profitMinor],
  ] as const;
  const expenseSummary = [
    ["ledger.billable", totals.billableMinor],
    ["ledger.nonBillable", totals.nonBillableMinor],
    ["ledger.monthlyAvg", totals.averageMinor],
  ] as const;
  const empty = totals.expenses.length === 0 && totals.incomes.length === 0;

  return <div className="ledger-overview">
    <section className="ledger-overview-main">
      <h2>{t({ key: "ledger.profitLoss" })}</h2>
      <div className="ledger-summary">
        {summary.map(([key, amount]) => <div key={key}>
          <span>{t({ key })}</span>
          <strong>{displayLedgerMoney(locale, amount, period.currency)}</strong>
        </div>)}
      </div>
      {empty ? <div className="ledger-income-empty">
        <h3>{t({ key: data.expenses.length || data.incomes.length ? "ledger.periodEmpty" : "ledger.overviewEmpty" })}</h3>
        <p>{t({ key: "ledger.unlock" })}</p>
        <div className="ledger-overview-actions">
          <button className="ledger-primary" disabled={!editable} onClick={event => {
            if (!isCurrent()) return;
            event.currentTarget.focus();
            onAddIncome();
          }}>{t({ key: "ledger.addIncome" })}</button>
          <button disabled={!editable} onClick={event => {
            if (!isCurrent()) return;
            event.currentTarget.focus();
            onAddExpense();
          }}>{t({ key: "ledger.addExpense" })}</button>
        </div>
      </div> : <LedgerSummaryChart data={data} period={period} isCurrent={isCurrent} />}
      <p className="ledger-income-navigation"><button onClick={onIncome}>{t({ key: "ledger.viewIncome" })}</button></p>
      <div className="ledger-expense-heading">
        <h2>{t({ key: "ledger.expenses" })}</h2>
        <div>
          <button onClick={onExpenses}>{t({ key: "ledger.viewExpenses" })}</button>
          <button onClick={onCategories}>{t({ key: "ledger.editCategories" })}</button>
        </div>
      </div>
      <div className="ledger-expense-stats">
        {expenseSummary.map(([key, amount]) => <span key={key} title={key === "ledger.monthlyAvg" ? t({ key: "ledger.averageHelp", values: { months: totals.months } }) : undefined}>
          <strong>{displayLedgerMoney(locale, amount, period.currency)}</strong> {t({ key })}
        </span>)}
      </div>
      <LedgerExpenseBreakdown groups={totals.groups} currency={period.currency} isCurrent={isCurrent} />
    </section>
    <LedgerOverviewReports onExport={onExport} disabled={pending} isCurrent={isCurrent} />
  </div>;
}
