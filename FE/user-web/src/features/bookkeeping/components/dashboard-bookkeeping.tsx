import type { ReactNode } from "react";
import type { LedgerData } from "../model/bookkeeping-types";
type DashboardLedgerProps = { summary?: (data: LedgerData, period: Period) => ReactNode; recentPeriod?: { from: string; to: string } };
import { Link, useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeeping } from "../hooks/use-bookkeeping";
import { defaultLedgerPeriod } from "../hooks/use-bookkeeping-navigation";
import { ledgerMoney, ledgerPeriod, ledgerView } from "../model/bookkeeping-values";
import type { LedgerCurrency, LedgerPeriod as Period } from "../model/bookkeeping-types";
import { LedgerPeriod } from "./ledger-period";
import { LedgerSummaryChart } from "./ledger-summary-chart";
// 기능 : 대시보드의 장부 읽기를 권한·작업공간·시나리오·이력 단위로 교체한다.
export function DashboardBookkeeping(props: DashboardLedgerProps) {
  const { state: preview } = usePreviewEnvironment(); const { state } = useBookkeepingStore(); const location = useLocation();
  return <DashboardLedger {...props} key={`${preview.revision}:${state.scenario}:${location.key}`} />;
}
// 기능 : 장부와 같은 기간·통화 원본만 집계하여 저장·삭제 후 고정 0원 표시가 남지 않게 한다.
function DashboardLedger({ summary, recentPeriod }: DashboardLedgerProps) {
  const query = useBookkeeping(); const location = useLocation(); const navigate = useNavigate(); const params = new URLSearchParams(location.search);
  const period = { from: params.get("ledgerFrom") ?? defaultLedgerPeriod.from, to: params.get("ledgerTo") ?? defaultLedgerPeriod.to, currency: (params.get("ledgerCurrency") ?? defaultLedgerPeriod.currency) as LedgerCurrency };
  let invalid = false; try { ledgerPeriod(period); } catch { invalid = true; }
  // 기능 : 대시보드 기간 변경도 URL과 기존 이력 문맥을 보존한다.
  function update(value: Period, replace = false) { const next = new URLSearchParams(location.search); next.set("ledgerFrom", value.from); next.set("ledgerTo", value.to); next.set("ledgerCurrency", value.currency); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, replace }); }
  const totals = !invalid && query.data ? ledgerView(query.data, period) : null;
  return <section className="setup-dashboard-section ledger-dashboard" aria-label="Dashboard bookkeeping"><h2>Profit &amp; Loss</h2>{invalid ? <p role="alert">Invalid dashboard ledger period.<button onClick={() => update(defaultLedgerPeriod, true)}>Reset dashboard period</button></p> : <><LedgerPeriod value={period} onApply={update} />{recentPeriod && <button onClick={() => update({ ...recentPeriod, currency: period.currency })}>Last 6 Months</button>}<Link to={`/app/bookkeeping?from=${period.from}&to=${period.to}&currency=${period.currency}`} state={{ dashboardReturn: { workspaceId: query.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>View Bookkeeping</Link>{query.isFetching && <p role="status">Loading bookkeeping…</p>}{query.error ? <p role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry bookkeeping</button></p> : query.data && totals && <><LedgerSummaryChart data={query.data} period={period} compact={!!summary} /><>{summary?.(query.data, period)}</><details open={!summary}><summary>Bookkeeping totals</summary><div className="setup-totals">{[["Invoice Payments", totals.paidMinor], ["Other Income", totals.manualMinor], ["Expenses", totals.expenseMinor], ["Profit", totals.profitMinor]].map(([label, amount]) => <div key={label} data-ledger-total={label}>{label}<strong>{ledgerMoney(Number(amount), period.currency)}</strong></div>)}</div></details>{!totals.incomes.length && !totals.expenses.length && <p>{query.data.incomes.length || query.data.expenses.length ? "No transactions in this period and currency." : "No income or expenses yet."}</p>}</>}</>}</section>;
}
