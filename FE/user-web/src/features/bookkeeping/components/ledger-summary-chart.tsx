import type { LedgerData, LedgerPeriod } from "../model/bookkeeping-types";
import { ledgerMoney, ledgerView } from "../model/bookkeeping-values";
// 기능 : G63 공통 조회의 거래만 월별 표시하여 원본에 없는 과거 합계를 만들지 않는다.
export function LedgerSummaryChart({ data, period }: { data: LedgerData; period: LedgerPeriod }) {
  const view = ledgerView(data, period); const firstYear = Number(period.from.slice(0, 4)), lastYear = Number(period.to.slice(0, 4));
  const months = Array.from({ length: (lastYear - firstYear + 1) * 12 }, (_, index) => `${firstYear + Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, "0")}`);
  const incomes = months.map(month => view.incomes.filter(row => row.day.startsWith(month)).reduce((sum, row) => sum + row.amountMinor, 0));
  const expenses = months.map(month => view.expenses.filter(row => row.day.startsWith(month)).reduce((sum, row) => sum + row.amountMinor, 0));
  const profits = incomes.map((income, index) => income - expenses[index]!); const high = Math.max(100, ...incomes, ...expenses, ...profits); const low = Math.min(0, ...profits);
  // 기능 : 원시 정수 금액을 SVG 표시 좌표로만 변환한다.
  function points(values: number[]) { return values.map((value, index) => `${30 + index * 528 / (months.length - 1)},${170 - (value - low) / (high - low) * 140}`).join(" "); }
  return <div className="ledger-chart"><svg viewBox="0 0 600 210" role="img" aria-label={`Income, expenses and profit from ${period.from} to ${period.to}; only the selected period and currency are included`}>
    {[30, 65, 100, 135, 170].map(y => <line key={y} x1="30" x2="558" y1={y} y2={y} stroke="#e5e9e3" />)}
    <polyline points={points(incomes)} stroke="#5aae31" strokeWidth="2" fill="none" /><polyline points={points(expenses)} stroke="#d8b83e" strokeWidth="2" fill="none" /><polyline points={points(profits)} stroke="#263c30" strokeWidth="2" fill="none" />
    {months.filter((_, index) => index % Math.ceil(months.length / 6) === 0).map(month => <text key={month} x={30 + months.indexOf(month) * 528 / (months.length - 1)} y="195" fill="#929c94" fontSize="11">{new Intl.DateTimeFormat("en-US", { month: "short", ...(firstYear !== lastYear ? { year: "2-digit" as const } : {}), timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`))}</text>)}
  </svg><small>{ledgerMoney(low, period.currency)} — {ledgerMoney(high, period.currency)}</small></div>;
}
