import { useId, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useLocation } from "react-router-dom";
import { projectDuration } from "@/features/projects";
import { ledgerMoney } from "@/features/bookkeeping";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardTime } from "../model/dashboard-time";
import { dashboardDay, shiftDay } from "../model/dashboard-values";
import { DashboardPeriod, type DashboardRange } from "./dashboard-period";
import { DashboardLink } from "./dashboard-navigation";
import { DashboardStatus } from "./dashboard-status";
// 기능 : 별도 UTC 시간 기간을 보존하고 차트 재조회에서도 Retry 상태 영역의 초점을 유지한다.
export function DashboardTime() {
  const query = useDashboard(), location = useLocation(), today = dashboardDay(query.store.now());
  return <section className="setup-dashboard-section" aria-label="Dashboard time"><h2>Time Tracked</h2><DashboardPeriod name="time" defaults={{ from: shiftDay(today, -14), to: today }}>{range => <><DashboardStatus sources={["Time"]} /><TimeChart key={`${location.key}:${query.version}:${query.dataUpdatedAt}:${query.fetchStatus}`} range={range} /></>}</DashboardPeriod></section>;
}
// 기능 : 일별 청구/미청구 막대·키보드 툴팁·전체 원시 기록 합계를 같은 데이터로 표시한다.
function TimeChart({ range }: { range: DashboardRange }) {
  const query = useDashboard(), [active, setActive] = useState<number | null>(null), [cursor, setCursor] = useState(0), tooltip = useId();
  const summary = query.data?.time ? dashboardTime(query.data.time.entries, range.from, range.to) : null;
  const high = Math.max(1, ...(summary?.days.map(row => row.billed.seconds + row.unbilled.seconds + row.nonbillable.seconds) ?? []));
  const selected = active === null ? null : summary?.days[active];
  // 기능 : 포인터 이탈 뒤에도 초점 날짜의 툴팁을 유지하되 Escape로 닫은 표시는 다시 열지 않는다.
  function handlePointerLeave(event: MouseEvent<HTMLDivElement>) {
    if (!query.isCurrent()) return;
    const focused = Array.from(event.currentTarget.querySelectorAll('.dashboard-time-bars button')).findIndex(button => button === document.activeElement);
    setActive(previous => previous === null || focused < 0 ? null : focused);
  }
  // 기능 : 현재 조회의 날짜만 표시하고 다른 날짜의 이전 blur는 새 툴팁을 닫지 않는다.
  function show(index: number) { if (query.isCurrent()) setActive(index); }
  // 기능 : 키보드 탐색의 현재 날짜와 툴팁을 함께 유지한다.
  function focus(index: number) { if (!query.isCurrent()) return; setActive(index); setCursor(index); }
  // 기능 : 현재 떠나는 날짜가 소유한 툴팁만 닫는다.
  function hide(index: number) { if (query.isCurrent()) setActive(previous => previous === index ? null : previous); }
  // 기능 : 현재 조회의 키보드 탐색만 같은 차트 안에서 실행한다.
  function keyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) { if (!summary) return; if (!query.isCurrent()) return; if (event.key === "Escape") { setActive(null); return; } const next = event.key === "ArrowRight" ? Math.min(summary.days.length - 1, index + 1) : event.key === "ArrowLeft" ? Math.max(0, index - 1) : event.key === "Home" ? 0 : event.key === "End" ? summary.days.length - 1 : null; if (next !== null) { event.preventDefault(); event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus(); } }
  const referenced = new Set(query.data?.invoices?.documents.flatMap(row => row.deliveries.filter(delivery => delivery.cancelledAt === null).flatMap(delivery => delivery.snapshot.content.items.flatMap(item => item.time?.map(time => time.id) ?? []))) ?? []);
  return <>{!query.isFetching && summary && <><div className="dashboard-time-chart" onMouseLeave={handlePointerLeave}><div className="dashboard-time-bars" role="group" aria-label="Daily saved time">{summary.days.map((row, index) => <button key={row.day} tabIndex={cursor === index ? 0 : -1} aria-label={`${row.day} saved time`} aria-describedby={active === index ? tooltip : undefined} onMouseEnter={() => show(index)} onFocus={() => focus(index)} onBlur={() => hide(index)} onClick={() => show(index)} onKeyDown={event => keyDown(event, index)}><span className="time-bar-billed" style={{ height: `${row.billed.seconds / high * 100}%` }} /><span className="time-bar-unbilled" style={{ height: `${row.unbilled.seconds / high * 100}%` }} /><span className="time-bar-nonbillable" style={{ height: `${row.nonbillable.seconds / high * 100}%` }} /></button>)}</div>
    {selected && <div role="tooltip" id={tooltip} className="dashboard-time-tooltip"><strong>{selected.day} · UTC</strong><div>Billed <span>{projectDuration(selected.billed.seconds)}</span></div><div>Unbilled <span>{projectDuration(selected.unbilled.seconds)}</span></div><div>Billed Amount <span>{ledgerMoney(selected.billed.amountMinor, "USD")}</span></div><div>Unbilled Amount <span>{ledgerMoney(selected.unbilled.amountMinor, "USD")}</span></div>{selected.nonbillable.seconds > 0 && <div>Non-billable <span>{projectDuration(selected.nonbillable.seconds)}</span></div>}</div>}
    <div className="dashboard-time-axis">{summary.days.filter((_, index) => index % Math.ceil(summary.days.length / 8) === 0).map(row => <span key={row.day}>{row.day.slice(5)}</span>)}</div></div>
    <div className="setup-totals dashboard-time-totals">{[["Unbilled Hours", projectDuration(summary.unbilled.seconds)], ["Unbilled Amount", ledgerMoney(summary.unbilled.amountMinor, "USD")], ["Billed Hours", projectDuration(summary.billed.seconds)], ["Billed Amount", ledgerMoney(summary.billed.amountMinor, "USD")]].map(([label, value]) => <div key={label}>{label}<strong>{value}</strong></div>)}</div>
    {!summary.ids.length && <p>{query.data?.time?.entries.length ? "No saved time in this period." : "No saved time entries yet."}</p>}
    <DashboardLink current={query.isCurrent} to={`/app/time-tracking?from=${range.from}&to=${range.to}`}>View time entries</DashboardLink><details><summary>Time summary scope</summary><p>Saved USD time only, inclusive UTC dates. Active timer elapsed time and captured historical aggregates are excluded. Non-billable: {projectDuration(summary.nonbillable.seconds)}. Unpriced entries: {summary.unbilled.unpriced + summary.billed.unpriced}.</p><p>{query.data?.invoices ? `${summary.ids.filter(id => referenced.has(id)).length} saved entries referenced by active local invoice delivery snapshots. This reservation does not rewrite source Billed or mark time Paid.` : "Invoice reservation references are unavailable."}</p></details>
  </>}</>;
}
