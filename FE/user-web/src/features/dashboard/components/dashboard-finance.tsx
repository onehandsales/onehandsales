import { formatMoney } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { DashboardBookkeeping,type LedgerData,type LedgerPeriod } from "@/features/bookkeeping";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardFinance,dashboardSixMonths } from "../model/dashboard-values";
import { DashboardLink } from "./dashboard-navigation";
import { DashboardStatus } from "./dashboard-status";
// 기능 : 기존 장부 차트와 receipt 집계를 유지하고 별도 의미의 청구 잔액 카드를 추가한다.
export function DashboardFinance() { const query = useDashboard(); return <DashboardBookkeeping recentPeriod={dashboardSixMonths(query.store.now())} summary={(data, period) => <FinancialCards data={data} period={period} />} />; }
// 기능 : 재무 원본 조회 실패를 0원으로 표시하지 않고 저장된 문서·receipt 범위만 설명한다.
function FinancialCards({ data, period }: { data: LedgerData; period: LedgerPeriod }) {
  const { t, locale } = useLocale();
  const query = useDashboard(); const result = query.data?.invoices ? dashboardFinance(query.data.invoices, data, period, query.store.now()) : null;
  return <><DashboardStatus sources={["Invoices"]} />{!query.isFetching && result && <><div className="setup-totals dashboard-finance-cards">{([["Outstanding", "dash.outstanding", result.outstanding], ["Overdue", "dash.overdue", result.overdue], ["Paid & Pending", "dash.paidPending", result.paid], ["Other Income", "dash.otherIncome", result.other]] as const).map(([label, key, amount]) => <div key={label} data-dashboard-finance={label}>{t({ key })}<strong>{formatMoney(locale, amount / 100, period.currency)}</strong></div>)}</div><DashboardLink current={query.isCurrent} to="/app/invoices">{t({ key: "dash.viewInvoices" })}</DashboardLink> · <DashboardLink current={query.isCurrent} to={`/app/bookkeeping?tab=income&from=${period.from}&to=${period.to}&currency=${period.currency}`}>{t({ key: "dash.viewIncome" })}</DashboardLink></>}</>;
}
