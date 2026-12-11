import { PreviewError } from "@/features/preview";
import { formatMoney } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { useContext, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import type { LedgerData } from "../model/bookkeeping-types";
type DashboardLedgerProps = { summary?: (data: LedgerData, period: Period) => ReactNode; recentPeriod?: { from: string; to: string } };
import { Link, useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { BookkeepingEntryContext } from "../model/bookkeeping-entry-context";
import { useBookkeepingEntry } from "../hooks/use-bookkeeping-entry";
import { useBookkeeping } from "../hooks/use-bookkeeping";
import { defaultLedgerPeriod } from "../hooks/use-bookkeeping-navigation";
import { ledgerPeriod, ledgerView } from "../model/bookkeeping-values";
import type { LedgerCurrency, LedgerPeriod as Period } from "../model/bookkeeping-types";
import { LedgerPeriod } from "./ledger-period";
import { LedgerSummaryChart } from "./ledger-summary-chart";
// 기능 : 대시보드의 장부 읽기를 권한·작업공간·시나리오·이력 단위로 교체한다.
export function DashboardBookkeeping(props: DashboardLedgerProps) {
  const { state: preview } = usePreviewEnvironment(); const { state } = useBookkeepingStore(); const location = useLocation();
  const section = useRef<HTMLElement>(null), entry = useBookkeepingEntry(), source = useContext(BookkeepingEntryContext)!;
  const pendingFocus = useRef<{ key: string; targetKey: string; revision: number; context: number; selector: string; search: string; owner: Element | null } | null>(null);
  // 기능 : 사용자가 확정한 기간 이동에서만 같은 접근 문맥의 새 컨트롤에 초점을 복귀한다.
  useLayoutEffect(function restorePeriodFocus() {
    const pending = pendingFocus.current; pendingFocus.current = null;
    if (pending && pending.key !== location.key && pending.targetKey === location.key && pending.revision === preview.revision && pending.context === state.contextRevision && entry.isCurrent() && pending.search === location.search && (document.activeElement === pending.owner || document.activeElement === document.body)) section.current?.querySelector<HTMLElement>(pending.selector)?.focus();
  }, [location.key, location.search, preview.revision, state.contextRevision, entry]);
  // 기능 : 이력 이동·권한 변경과 구분할 명시적 기간 확정의 진입점을 보존한다.
  function handlePrepareFocus(selector: string, search: string) { if (!entry.isCurrent()) return; const owner = document.activeElement; pendingFocus.current = owner === document.body || owner?.id === "main-content" || section.current?.contains(owner) ? { key: location.key, targetKey: "", revision: preview.revision, context: state.contextRevision, selector, search, owner } : null;
    const pending = pendingFocus.current;
    // 기능 : 확정이 실제로 만든 이력 key만 기록해 같은 URL의 다음 방문과 구분한다.
    return function bindDestination() { if (pending && pendingFocus.current === pending) pending.targetKey = source.getKey(); };
  }
  return <DashboardLedger {...props} section={section} onPrepareFocus={handlePrepareFocus} key={`${preview.revision}:${state.contextRevision}:${location.key}`} />;
}
// 기능 : 장부와 같은 기간·통화 원본만 집계하여 저장·삭제 후 고정 0원 표시가 남지 않게 한다.
function DashboardLedger({ summary, recentPeriod, section, onPrepareFocus }: DashboardLedgerProps & { section: RefObject<HTMLElement | null>; onPrepareFocus(selector: string, search: string): (() => void) | undefined }) {
  const { t, locale } = useLocale();
  const query = useBookkeeping(); const location = useLocation(); const navigate = useNavigate(); const params = new URLSearchParams(location.search);
  const period = { from: params.get("ledgerFrom") ?? defaultLedgerPeriod.from, to: params.get("ledgerTo") ?? defaultLedgerPeriod.to, currency: (params.get("ledgerCurrency") ?? defaultLedgerPeriod.currency) as LedgerCurrency };
  let invalid = false; try { ledgerPeriod(period); } catch { invalid = true; }
  // 기능 : 대시보드 기간 변경도 URL과 기존 이력 문맥을 보존한다.
  function update(value: Period, replace = false, selector = ".ledger-period button") { if (!query.entry.isCurrent()) return; const next = new URLSearchParams(location.search); next.set("ledgerFrom", value.from); next.set("ledgerTo", value.to); next.set("ledgerCurrency", value.currency); const bindDestination = onPrepareFocus(selector, "?" + next.toString()); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, replace }); bindDestination?.(); }
  // 기능 : 현재 준비된 장부 버전만 차트와 상세 이동을 제어한다.
  function currentData() { return query.entry.isCurrent() && query.store.getSnapshot().version === query.state.version && !query.isFetching && !query.error; }
  // 기능 : 현재 URL 오류만 기본 기간으로 복구한다.
  function reset() { update(defaultLedgerPeriod, true); }
  // 기능 : 최근 기간을 명시적으로 확정하고 해당 진입점으로 복귀한다.
  function recent() { if (recentPeriod) update({ ...recentPeriod, currency: period.currency }, false, "[data-ledger-recent]"); }
  // 기능 : 이전 방문의 장부 진입을 차단한다.
  function open(event: React.MouseEvent<HTMLAnchorElement>) { if (!query.entry.isCurrent()) event.preventDefault(); }
  // 기능 : 현재 오류 Retry에서만 사라지는 버튼의 초점을 영역에 보존한다.
  function retry() { if (!query.entry.isCurrent() || !query.error || query.isFetching || query.store.getSnapshot().version !== query.state.version) return; const request = query.retry(); if (request && section.current?.contains(document.activeElement)) section.current.focus(); }
  const totals = !invalid && !query.isFetching && !query.error && query.data ? ledgerView(query.data, period) : null;
  return <section ref={section} tabIndex={-1} className="setup-dashboard-section ledger-dashboard" aria-label={t({ key: "dash.bookkeepingRegion" })}><h2>{t({ key: summary ? "workspace.finance" : "dash.profitLoss" })}</h2>{query.data && totals && summary?.(query.data, period)}{invalid ? <p role="alert">{t({ key: "dash.invalidLedger" })}<button onClick={reset}>{t({ key: "dash.resetLedger" })}</button></p> : <><LedgerPeriod value={period} onApply={update} current={query.entry.isCurrent} />{recentPeriod && <button data-ledger-recent onClick={recent}>{t({ key: "dash.recentMonths" })}</button>}<Link onClick={open} to={`/app/bookkeeping?from=${period.from}&to=${period.to}&currency=${period.currency}`} state={{ dashboardReturn: { workspaceId: query.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{t({ key: "dash.viewBookkeeping" })}</Link>{query.isFetching && <p role="status">{t({ key: "dash.loadingLedger" })}</p>}{query.error ? <p role="alert">{t({ key: query.error instanceof PreviewError && query.error.kind === "denied" ? "dash.denied" : "dash.loadError", values: { sources: t({ key: "nav.bookkeeping" }) } })}<button onClick={retry}>{t({ key: "dash.retryLedger" })}</button></p> : query.data && totals && <>{summary ? <details className="dashboard-chart-disclosure"><summary>{t({ key: "workspace.financeChart" })}</summary><LedgerSummaryChart data={query.data} period={period} compact isCurrent={currentData} /></details> : <LedgerSummaryChart data={query.data} period={period} compact={false} isCurrent={currentData} />}<details open={!summary}><summary>{t({ key: "dash.ledgerTotals" })}</summary><div className="setup-totals">{([["Invoice Payments", "dash.invoicePayments", totals.paidMinor], ["Other Income", "dash.otherIncome", totals.manualMinor], ["Expenses", "dash.expenses", totals.expenseMinor], ["Profit", "dash.profit", totals.profitMinor]] as const).map(([label, key, amount]) => <div key={label} data-ledger-total={label}>{t({ key })}<strong>{formatMoney(locale, amount / 100, period.currency)}</strong></div>)}</div></details>{!totals.incomes.length && !totals.expenses.length && <p>{t({ key: query.data.incomes.length || query.data.expenses.length ? "dash.noTransactionsPeriod" : "dash.noTransactions" })}</p>}</>}</>}</section>;
}
