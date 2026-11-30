import { useId, useRef, useState } from "react";
import { FileText, Receipt, Send } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardDay, dashboardTimeline, shiftDay } from "../model/dashboard-values";
import { DashboardPeriod, type DashboardRange } from "./dashboard-period";
import { DashboardStatus } from "./dashboard-status";
import { DashboardLink } from "./dashboard-navigation";
// 기능 : 주입 시계 주변 기간의 프로젝트·문서만 타임라인으로 연결한다.
export function DashboardTimeline() {
  const query = useDashboard(); const today = dashboardDay(query.store.now()), location = useLocation();
  return <section className="setup-dashboard-section" aria-label="Project timeline"><h2>Project Timeline</h2><DashboardPeriod name="timeline" defaults={{ from: shiftDay(today, -14), to: shiftDay(today, 14) }}>{range => <Timeline key={`${location.key}:${query.version}`} range={range} today={today} />}</DashboardPeriod></section>;
}
// 기능 : 날짜가 같은 문서들을 단일 팝오버로 열고 hover·키보드에서 같은 ID로 이동한다.
function Timeline({ range, today }: { range: DashboardRange; today: string }) {
  const query = useDashboard(), [active, setActive] = useState<string | null>(null), popup = useId(); const data = query.data;
  const timeline = useRef<HTMLDivElement>(null);
  // 기능 : 다른 항목의 hover가 키보드로 읽는 팝오버와 그 안의 초점을 제거하지 않게 한다.
  function handlePointerEnter(key: string) {
    if (timeline.current?.contains(document.activeElement) && document.activeElement?.closest('.dashboard-timeline-point')) return;
    setActive(key);
  }
  const items = data ? dashboardTimeline(data).filter(row => row.day >= range.from && row.day <= range.to) : [];
  const days = Math.max(1, (Date.parse(range.to) - Date.parse(range.from)) / 86400000);
  // 기능 : 원시 문서 날짜를 변경하지 않고 기간 내 표시 좌표만 계산한다.
  function position(day: string) { return Math.max(0, Math.min(100, (Date.parse(day) - Date.parse(range.from)) / 86400000 / days * 100)); }
  return <><DashboardStatus sources={["Projects", "Invoices", "Contracts", "Proposals"]} />{!query.isFetching && data?.projects && <div ref={timeline} className="dashboard-timeline">
    <div className="dashboard-timeline-axis"><span>{range.from}</span><span>{range.to}</span></div>
    {data.projects.map(project => { const dates = [...new Set(items.filter(row => row.projectId === project.id).map(row => row.day))]; return <div className="dashboard-timeline-row" key={project.id} data-timeline-project={project.id}><DashboardLink to={`/app/projects/${encodeURIComponent(project.id)}`}>{project.name}</DashboardLink><div className="dashboard-timeline-track">{today >= range.from && today <= range.to && <span className="dashboard-today" style={{ left: `${position(today)}%` }} title={`Today ${today} UTC`} />}{dates.map(day => { const rows = items.filter(row => row.projectId === project.id && row.day === day), key = `${project.id}:${day}`, open = active === key; return <div className="dashboard-timeline-point" key={key} style={{ left: `${Math.max(2, Math.min(96, position(day)))}%` }} onMouseEnter={() => handlePointerEnter(key)} onMouseLeave={event => { if (!event.currentTarget.contains(document.activeElement)) setActive(previous => previous === key ? null : previous); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(null); }} onKeyDown={event => { if (event.key === "Escape") { event.currentTarget.querySelector("button")?.focus(); setActive(null); } }}>
      <button aria-label={`${project.name}: ${rows.length} documents, ${day}`} aria-expanded={open} aria-controls={open ? popup : undefined} onFocus={() => setActive(key)} onClick={() => setActive(key)}>{rows.slice(0, 3).map(row => row.kind === "Invoice" ? <Receipt key={row.id} size={16} /> : row.kind === "Proposal" ? <Send key={row.id} size={16} /> : <FileText key={row.id} size={16} />)}</button>
      {open && <div id={popup} className="dashboard-document-popover" style={{ transform: position(day) < 50 ? "none" : "translateX(-100%)" }} role="region" aria-label={`Documents on ${day}`}>{rows.map(row => <DashboardLink key={row.id} to={row.path}><small>{row.kind.toUpperCase()} · {row.status}</small><strong>{row.title}</strong><span>{row.dateLabel} {row.day}</span></DashboardLink>)}</div>}
    </div>; })}</div></div>; })}
    {!items.length && data.invoices && data.contracts && data.proposals && <p>No current activity in time frame.</p>}<small>UTC · Document dates and current status are shown separately.</small>
  </div>}</>;
}
