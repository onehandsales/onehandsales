import { DashboardBookkeeping, ledgerMoney, type LedgerData, type LedgerPeriod } from "@/features/bookkeeping";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardFinance, dashboardSixMonths } from "../model/dashboard-values";
import { DashboardLink } from "./dashboard-navigation";
import { DashboardStatus } from "./dashboard-status";
// 기능 : 기존 장부 차트와 receipt 집계를 유지하고 별도 의미의 청구 잔액 카드를 추가한다.
export function DashboardFinance() { const query = useDashboard(); return <DashboardBookkeeping recentPeriod={dashboardSixMonths(query.store.now())} summary={(data, period) => <FinancialCards data={data} period={period} />} />; }
// 기능 : 재무 원본 조회 실패를 0원으로 표시하지 않고 저장된 문서·receipt 범위만 설명한다.
function FinancialCards({ data, period }: { data: LedgerData; period: LedgerPeriod }) {
  const query = useDashboard(); const result = query.data?.invoices ? dashboardFinance(query.data.invoices, data, period, query.store.now()) : null;
  return <><DashboardStatus sources={["Invoices"]} />{!query.isFetching && result && <><div className="setup-totals dashboard-finance-cards">{[["Outstanding", result.outstanding], ["Overdue", result.overdue], ["Paid & Pending", result.paid], ["Other Income", result.other]].map(([label, amount]) => <div key={label} data-dashboard-finance={label}>{label}<strong>{ledgerMoney(Number(amount), period.currency)}</strong></div>)}</div><DashboardLink current={query.isCurrent} to="/app/invoices">View invoices</DashboardLink> · <DashboardLink current={query.isCurrent} to={`/app/bookkeeping?tab=income&from=${period.from}&to=${period.to}&currency=${period.currency}`}>View income</DashboardLink><details><summary>Financial summary scope</summary><p>Outstanding: positive balances on Sent invoices issued in this period, not overdue as of UTC today. Overdue: those balances with an earlier due date. Drafted, Scheduled and captured samples without a stored status are excluded.</p><p>Paid &amp; Pending: individual recorded payments in this period only. Pending settlement is not modeled. Other Income: manual income. The graph also includes expenses and the saved personal-expense setting. No currency conversion or synthetic payment records.</p></details></>}</>;
}
