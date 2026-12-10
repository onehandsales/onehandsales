import { Popover } from "@/components/ui/popover";
import { useLocale } from "@/lib/i18n/use-locale";
import { useId, useRef, useState, type MouseEvent, type FocusEvent, type KeyboardEvent } from "react";
import { formatMoney, formatDateOnly } from "@/lib/i18n/formatters";
import { dashboardStatus } from "../model/dashboard-display";
import { FileText, Receipt, Send } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardDay, dashboardTimeline, shiftDay, type TimelineItem } from "../model/dashboard-values";
import { DashboardPeriod, type DashboardRange } from "./dashboard-period";
import { DashboardStatus } from "./dashboard-status";
import { DashboardLink } from "./dashboard-navigation";
// 기능 : 주입 시계 주변 프로젝트·문서를 연결하고 타임라인 재조회와 Retry 초점 영역을 분리한다.
export function DashboardTimeline() {
  const { t } = useLocale();
  const query = useDashboard(); const today = dashboardDay(query.store.now()), location = useLocation();
  return <section className="setup-dashboard-section" aria-label={t({ key: "dash.timelineRegion" })}><h2>{t({ key: "dash.timeline" })}</h2><DashboardPeriod name="timeline" defaults={{ from: shiftDay(today, -14), to: shiftDay(today, 14) }}>{range => <><DashboardStatus sources={["Projects", "Invoices", "Contracts", "Proposals"]} /><Timeline key={`${location.key}:${query.version}:${query.dataUpdatedAt}:${query.fetchStatus}`} range={range} today={today} /></>}</DashboardPeriod></section>;
}
// 기능 : 날짜가 같은 문서들을 단일 팝오버로 열고 hover·키보드에서 같은 ID로 이동한다.
function Timeline({ range, today }: { range: DashboardRange; today: string }) {
  const { t, locale } = useLocale();
  const query = useDashboard(), [active, setActive] = useState<string | null>(null), popup = useId(); const data = query.data;
  const timeline = useRef<HTMLDivElement>(null);
  // 기능 : 다른 항목의 hover가 키보드로 읽는 팝오버와 그 안의 초점을 제거하지 않게 한다.
  function handlePointerEnter(key: string) {
    if (!query.isCurrent()) return;
    if (timeline.current?.contains(document.activeElement) && document.activeElement?.closest('.dashboard-timeline-point')) return;
    setActive(key);
  }
  // 기능 : 현재 조회의 날짜만 열고 초점·클릭에서 같은 팝오버를 유지한다.
  function show(key: string) { if (query.isCurrent()) setActive(key); }
  // 기능 : 해당 날짜가 소유한 현재 팝오버만 닫는다.
  function hide(key: string) { if (query.isCurrent()) setActive(previous => previous === key ? null : previous); }
  // 기능 : 현재 포인터 영역이 소유한 팝오버만 닫고 링크 초점은 보존한다.
  function leave(event: MouseEvent<HTMLDivElement>, key: string) { if (!event.currentTarget.contains(document.activeElement)) hide(key); }
  // 기능 : 다른 날짜로 이동한 초점이 이전 blur로 닫히지 않게 한다.
  function blur(event: FocusEvent<HTMLDivElement>, key: string) { if (!event.currentTarget.contains(event.relatedTarget)) hide(key); }
  // 기능 : 현재 팝오버의 Escape만 진입 버튼으로 초점을 돌린다.
  function keyDown(event: KeyboardEvent<HTMLDivElement>, key: string) { if (!query.isCurrent() || event.nativeEvent.isComposing || event.keyCode === 229 || event.key !== "Escape" || active !== key) return; event.currentTarget.querySelector("button")?.focus(); hide(key); }
  const items = data ? dashboardTimeline(data, locale).filter(row => row.day >= range.from && row.day <= range.to) : [];
  const days = Math.max(1, (Date.parse(range.to) - Date.parse(range.from)) / 86400000);
  // 기능 : 원시 문서 날짜를 변경하지 않고 기간 내 표시 좌표만 계산한다.
  function position(day: string) { return Math.max(0, Math.min(100, (Date.parse(day) - Date.parse(range.from)) / 86400000 / days * 100)); }
  return <>{!query.isFetching && data?.projects && <div ref={timeline} className="dashboard-timeline">
    <div className="dashboard-timeline-axis"><span>{formatDateOnly(locale, range.from)}</span><span>{formatDateOnly(locale, range.to)}</span></div>
    {data.projects.map(project => { const dates = [...new Set(items.filter(row => row.projectId === project.id).map(row => row.day))]; return <div className="dashboard-timeline-row" key={project.id} data-timeline-project={project.id}><DashboardLink current={query.isCurrent} to={`/app/projects/${encodeURIComponent(project.id)}`}>{project.name}</DashboardLink><div className="dashboard-timeline-track">{today >= range.from && today <= range.to && <span className="dashboard-today" style={{ left: `${position(today)}%` }} title={t({ key: "dash.today", values: { date: formatDateOnly(locale, today) } })} />}{dates.map(day => { const rows = items.filter(row => row.projectId === project.id && row.day === day), key = `${project.id}:${day}`, open = active === key; return <div className="dashboard-timeline-point" key={key} style={{ left: `${Math.max(2, Math.min(96, position(day)))}%` }} onMouseEnter={() => handlePointerEnter(key)} onMouseLeave={event => leave(event, key)} onBlur={event => blur(event, key)} onKeyDown={event => keyDown(event, key)}>
      <DocumentPoint rows={rows} day={day} name={project.name} open={open} popup={popup} current={query.isCurrent} onOpen={() => show(key)} onClose={() => hide(key)} />
    </div>; })}</div></div>; })}
    {!items.length && data.invoices && data.contracts && data.proposals && <p>{t({ key: "dash.noTimeline" })}</p>}<small>{t({ key: "dash.timelineNote" })}</small>
  </div>}</>;
}

// 기능 : 같은 날짜의 문서를 공통 top-layer 팝오버로 표시해 좁은 화면의 잘림을 막는다.
function DocumentPoint({ rows, day, name, open, popup, current, onOpen, onClose }: { rows: TimelineItem[]; day: string; name: string; open: boolean; popup: string; current: () => boolean; onOpen: () => void; onClose: () => void }) {
  const { t, locale } = useLocale(); const trigger = useRef<HTMLButtonElement>(null);
  // 기능 : Escape 복귀의 focus 이벤트가 현재 팝오버를 다시 열지 않게 마지막에 닫기를 확정한다.
  function keyDown(event: KeyboardEvent<HTMLDivElement>) { if (event.key !== "Escape" || !current()) return; event.preventDefault(); event.stopPropagation(); trigger.current?.focus(); onClose(); }
  return <><button ref={trigger} aria-label={t({ key: "dash.documents", values: { name, count: rows.length, date: formatDateOnly(locale, day) } })} aria-expanded={open} aria-controls={open ? popup : undefined} onFocus={onOpen} onClick={onOpen}>{rows.slice(0, 3).map(row => row.kind === "Invoice" ? <Receipt key={row.id} size={16} aria-hidden="true" /> : row.kind === "Proposal" ? <Send key={row.id} size={16} aria-hidden="true" /> : <FileText key={row.id} size={16} aria-hidden="true" />)}</button>
    {open && <Popover id={popup} anchorRef={trigger} className="dashboard-document-popover" label={t({ key: "dash.documentsOn", values: { date: formatDateOnly(locale, day) } })} onClose={onClose} onKeyDown={keyDown}>{rows.map(row => <DashboardLink current={current} key={row.id} to={row.path}><small>{t({ key: row.kind === "Invoice" ? "nav.invoices" : row.kind === "Contract" ? "nav.contracts" : "nav.proposals" })}{row.status !== row.kind && <> · {dashboardStatus(locale, row.status)}</>}</small><strong>{row.title}</strong><span>{row.total && <>{t({ key: "dash.total", values: { amount: formatMoney(locale, row.total.minor / 100, row.total.currency) } })} · </>}{t({ key: row.dateLabel === "Issued" ? "dash.issued" : "dash.drafted", values: { date: formatDateOnly(locale, row.day) } })}</span></DashboardLink>)}</Popover>}
  </>;
}
