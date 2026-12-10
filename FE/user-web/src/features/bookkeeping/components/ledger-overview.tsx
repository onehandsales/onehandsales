import type { LedgerData,LedgerPeriod } from "../model/bookkeeping-types";
import { ledgerMoney } from "../model/bookkeeping-values";
import { ledgerOverview } from "../model/ledger-overview";
import { LedgerExpenseBreakdown } from "./ledger-expense-breakdown";
import { LedgerOverviewReports } from "./ledger-overview-reports";
import { LedgerSummaryChart } from "./ledger-summary-chart";
// 기능 : 공통 장부의 같은 기간·통화 합계를 표시하며 별도 보고서나 가짜 과거 그래프를 생성하지 않는다.
export function LedgerOverview({ data, period, onExpenses, onCategories, onIncome, onAddIncome, onAddExpense, onExport, pending, editable, isCurrent }: { data: LedgerData; period: LedgerPeriod; onExpenses(): void; onCategories(): void; onIncome(): void; onAddIncome(): void; onAddExpense(): void; onExport(): boolean; pending: boolean; editable: boolean; isCurrent(): boolean }) {
  const totals = ledgerOverview(data, period);
  return <div className="ledger-overview"><section className="ledger-overview-main"><h2>Profit &amp; Loss</h2>{!totals.expenses.length && !totals.incomes.length ? <div className="ledger-income-empty"><h3>{data.expenses.length || data.incomes.length ? "No transactions in this period and currency." : "No income or expenses yet."}</h3><p>Unlock insights with your income and expenses.</p><button className="ledger-primary" disabled={!editable} onClick={event => { if (!isCurrent()) return; event.currentTarget.focus(); onAddIncome(); }}>Add Income</button> <button disabled={!editable} onClick={event => { if (!isCurrent()) return; event.currentTarget.focus(); onAddExpense(); }}>Add Expense</button></div> : <LedgerSummaryChart data={data} period={period} isCurrent={isCurrent} />}<p className="ledger-income-navigation"><button onClick={onIncome}>View Income</button></p><div className="ledger-summary">{[["Paid Before Fees", totals.paidMinor], ["Other Income", totals.manualMinor], ["Expenses", totals.expenseMinor], ["Profit", totals.profitMinor]].map(([name, amount]) => <div key={name}><span>{name}</span><strong>{ledgerMoney(Number(amount), period.currency)}</strong></div>)}</div>
    <div className="ledger-expense-heading"><h2>Expenses</h2><div><button onClick={onExpenses}>View Expenses</button> <button onClick={onCategories}>Edit Categories</button></div></div>
    <div className="ledger-expense-stats"><span><strong>{ledgerMoney(totals.billableMinor,period.currency)}</strong> Billable</span><span><strong>{ledgerMoney(totals.nonBillableMinor,period.currency)}</strong> Non-Billable</span><span title={`Average: selected expenses divided by ${totals.months} calendar months, including empty/partial months.`}><strong>{ledgerMoney(totals.averageMinor,period.currency)}</strong> Avg Per Month</span></div>
    <LedgerExpenseBreakdown groups={totals.groups} currency={period.currency} isCurrent={isCurrent}/>

  </section><LedgerOverviewReports onExport={onExport} disabled={pending} isCurrent={isCurrent}/></div>;
}
