import { LedgerSummaryChart } from "./ledger-summary-chart";
import type { LedgerData, LedgerPeriod } from "../model/bookkeeping-types";
import { ledgerMoney, ledgerView } from "../model/bookkeeping-values";
// 기능 : 공통 장부의 같은 기간·통화 합계를 표시하며 별도 보고서나 가짜 과거 그래프를 생성하지 않는다.
export function LedgerOverview({ data, period, onExpenses, onCategories }: { data: LedgerData; period: LedgerPeriod; onExpenses(): void; onCategories(): void }) {
  const totals = ledgerView(data, period);
  return <div className="ledger-overview"><section><h2>Profit &amp; Loss</h2><LedgerSummaryChart data={data} period={period} /><div className="ledger-summary">{[["Paid Before Fees", totals.paidMinor], ["Other Income", totals.manualMinor], ["Expenses", totals.expenseMinor], ["Profit", totals.profitMinor]].map(([name, amount]) => <div key={name}><span>{name}</span><strong>{ledgerMoney(Number(amount), period.currency)}</strong></div>)}</div>
    <h2>Expenses</h2><p><button onClick={onExpenses}>View Expenses</button> <button onClick={onCategories}>Edit Categories</button></p>
    <ul className="ledger-breakdown">{data.categories.map(category => { const minor = totals.expenses.filter(row => row.categoryId === category.id).reduce((sum, row) => sum + row.amountMinor, 0); return minor ? <li key={category.id}><span style={{ borderLeftColor: category.color }}>{category.name}</span><strong>{ledgerMoney(minor, period.currency)}</strong></li> : null; })}</ul>
  </section><aside><h2>Sync your Bonsai invoices with your QuickBooks account.</h2><button disabled title="External account connections are outside this local preview">Connect Account</button><h2>Financial Reports</h2>{["Profit & Loss Statement", "Invoices CSV", "Expenses CSV"].map(label => <p key={label}><button disabled title="Report export is outside this Goal">{label}</button></p>)}</aside></div>;
}
