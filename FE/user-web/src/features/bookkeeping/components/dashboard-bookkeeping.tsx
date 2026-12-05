import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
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
  const section = useRef<HTMLElement>(null);
  const pendingFocus = useRef<{ key: string; revision: number; scenario: string; selector: string } | null>(null);
  // 기능 : 사용자가 확정한 기간 이동에서만 같은 접근 문맥의 새 컨트롤에 초점을 복귀한다.
  useLayoutEffect(function restorePeriodFocus() {
    const pending = pendingFocus.current; pendingFocus.current = null;
    if (pending && pending.key !== location.key && pending.revision === preview.revision && pending.scenario === state.scenario) section.current?.querySelector<HTMLElement>(pending.selector)?.focus();
  }, [location.key, preview.revision, state.scenario]);
  // 기능 : 이력 이동·권한 변경과 구분할 명시적 기간 확정의 진입점을 보존한다.
  function handlePrepareFocus(selector: string) { pendingFocus.current = { key: location.key, revision: preview.revision, scenario: state.scenario, selector }; }
  return <DashboardLedger {...props} section={section} onPrepareFocus={handlePrepareFocus} key={`${preview.revision}:${state.scenario}:${location.key}`} />;
}
// 기능 : 장부와 같은 기간·통화 원본만 집계하여 저장·삭제 후 고정 0원 표시가 남지 않게 한다.
function DashboardLedger({ summary, recentPeriod, section, onPrepareFocus }: DashboardLedgerProps & { section: RefObject<HTMLElement | null>; onPrepareFocus(selector: string): void }) {
  const query = useBookkeeping(); const location = useLocation(); const navigate = useNavigate(); const params = new URLSearchParams(location.search);
  const period = { from: params.get("ledgerFrom") ?? defaultLedgerPeriod.from, to: params.get("ledgerTo") ?? defaultLedgerPeriod.to, currency: (params.get("ledgerCurrency") ?? defaultLedgerPeriod.currency) as LedgerCurrency };
  let invalid = false; try { ledgerPeriod(period); } catch { invalid = true; }
  // 기능 : 대시보드 기간 변경도 URL과 기존 이력 문맥을 보존한다.
  function update(value: Period, replace = false, selector = ".ledger-period button") { onPrepareFocus(selector); const next = new URLSearchParams(location.search); next.set("ledgerFrom", value.from); next.set("ledgerTo", value.to); next.set("ledgerCurrency", value.currency); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, replace }); }
  const totals = !invalid && query.data ? ledgerView(query.data, period) : null;
  return <section ref={section} className="setup-dashboard-section ledger-dashboard" aria-label="Dashboard bookkeeping"><h2>Profit &amp; Loss</h2>{invalid ? <p role="alert">Invalid dashboard ledger period.<button onClick={() => update(defaultLedgerPeriod, true)}>Reset dashboard period</button></p> : <><LedgerPeriod value={period} onApply={update} />{recentPeriod && <button data-ledger-recent onClick={() => update({ ...recentPeriod, currency: period.currency }, false, "[data-ledger-recent]")}>Last 6 Months</button>}<Link to={`/app/bookkeeping?from=${period.from}&to=${period.to}&currency=${period.currency}`} state={{ dashboardReturn: { workspaceId: query.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>View Bookkeeping</Link>{query.isFetching && <p role="status">Loading bookkeeping…</p>}{query.error ? <p role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry bookkeeping</button></p> : query.data && totals && <><LedgerSummaryChart data={query.data} period={period} compact={!!summary} isCurrent={query.entry.isCurrent} /><>{summary?.(query.data, period)}</><details open={!summary}><summary>Bookkeeping totals</summary><div className="setup-totals">{[["Invoice Payments", totals.paidMinor], ["Other Income", totals.manualMinor], ["Expenses", totals.expenseMinor], ["Profit", totals.profitMinor]].map(([label, amount]) => <div key={label} data-ledger-total={label}>{label}<strong>{ledgerMoney(Number(amount), period.currency)}</strong></div>)}</div></details>{!totals.incomes.length && !totals.expenses.length && <p>{query.data.incomes.length || query.data.expenses.length ? "No transactions in this period and currency." : "No income or expenses yet."}</p>}</>}</>}</section>;
}
