import { useLocale } from "@/lib/i18n/use-locale";
import { schedulingWall, schedulingWeekday, schedulingZone } from "../model/scheduling-copy";
import { useRef,useState,type FocusEvent,type KeyboardEvent } from "react";
import { useAvailabilityCalendars } from "../hooks/use-availability-calendars";
import { availableRange,intervalIssue,schedulingZones,toggleAvailability } from "../model/event-draft";
import type { AvailabilityDay,EventDraft } from "../model/scheduling-types";
import { AvailabilityRanges } from "./availability-ranges";
type Props = { draft: EventDraft; current: () => boolean; onChange: <K extends keyof EventDraft>(key: K, value: EventDraft[K] | ((prior: EventDraft[K]) => EventDraft[K])) => void };
// 기능 : 포함 캘린더·주간 격자·시간대를 하나의 초안에 연결하고 외부 충돌 조회와 구분한다.
export function EventAvailability({ draft, current, onChange }: Props) {
  const { t, locale } = useLocale();
  const query = useAvailabilityCalendars();
  const [calendarOpen, setCalendarOpen] = useState(false); const [start, setStart] = useState(540); const connection = query.data?.connections.find(value => value.id === draft.connectionId);
  const calendarTrigger = useRef<HTMLButtonElement>(null); const opened = useRef(false); const panelVersion = useRef(0); const panel = panelVersion.current; const hour = useRef(start);
  // 기능 : 현재 조회와 단계만 가용성 제어를 변경한다.
  function active() { return current() && query.ready && query.isCurrent(); }
  // 기능 : 포함 선택기의 이전 열림 제어를 다시 열린 패널과 분리한다.
  function panelCurrent() { return active() && opened.current && panel === panelVersion.current; }
  // 기능 : 격자 표시 구간을 동기 이동하고 이전 구간의 제어를 차단한다.
  function shiftHours(delta: number) { if (!active() || hour.current !== start) return; hour.current = Math.max(0, Math.min(930, start + delta)); setStart(hour.current); }
  // 기능 : 새 선택기 열림마다 고유한 수명을 부여한다.
  function togglePanel() { if (!active() || opened.current !== calendarOpen || panel !== panelVersion.current) return; opened.current = !opened.current; panelVersion.current++; setCalendarOpen(opened.current); }
  // 기능 : 캘린더 선택기만 닫고 원래 열기 버튼으로 초점을 돌린다.
  function closeCalendars() { if (!panelCurrent()) return; opened.current = false; panelVersion.current++; setCalendarOpen(false); const owner = document.activeElement; if (owner === document.body || owner?.closest(".included-control")) calendarTrigger.current?.focus(); }
  // 기능 : 선택기의 Escape가 전체 유형 초안을 취소하지 않게 분리한다.
  function calendarKeyDown(event: KeyboardEvent) { if (calendarOpen && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeCalendars(); } }
  // 기능 : 선택기 밖으로 초점이 이동하면 열린 패널만 닫는다.
  function calendarBlur(event: FocusEvent) { if (panelCurrent() && !event.currentTarget.contains(event.relatedTarget as Node | null)) { opened.current = false; panelVersion.current++; setCalendarOpen(false); } }
  // 기능 : 명시 캘린더 선택을 All과 구분하며 마지막 항목 제거는 All로 복구한다.
  function toggleCalendar(id: string, fromPanel = false) { if (!active() || (fromPanel && !panelCurrent()) || !connection?.calendars.some(row=>row.id===id)) return; onChange("includedCalendars", prior => { const selected = prior === "all" ? [] : prior; const next = selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id]; return next.length ? next : "all"; }); }
  // 기능 : 삭제된 칩의 이전 제거 이벤트로 캘린더를 다시 추가하지 않는다.
  function removeCalendar(id: string) { if (active()) onChange("includedCalendars", prior => { if (prior === "all" || !prior.includes(id)) return prior; const next = prior.filter(value => value !== id); return next.length ? next : "all"; }); }
  // 기능 : 최신 주간 초안의 지정 요일만 변경한다.
  function changeDay(id: number, update: (day: AvailabilityDay) => AvailabilityDay) { if (active()) onChange("weekly", days => days.map(day => day.day === id ? update(day) : day)); }
  // 기능 : 이전 격자 제어는 무시하고 최신 요일의 유효 구간만 반영한다.
  function toggleCell(day: AvailabilityDay, minute: number) { if (hour.current !== start) return; changeDay(day.day, current => !intervalIssue(current.ranges) && !intervalIssue(current.excluded) ? toggleAvailability(current, minute) : current); }
  if (!query.ready && (!query.isError || query.isFetching)) return <div className="availability-loading" role="status">{t({ key: "schedule.availabilityLoad" })}</div>;
  if (query.isError) return <p role="alert">{locale === "en" ? query.error.message : t({ key: "schedule.loadError" })}<button type="button" onClick={() => void query.retry()}>{t({ key: "schedule.includedRetry" })}</button></p>;
  return <div className="event-availability"><p>{t({ key: "schedule.availabilityHint" })}</p><div className="included-calendars"><span>{t({ key: "schedule.included" })}</span><div className="included-control" onKeyDown={calendarKeyDown} onBlur={calendarBlur}>{draft.includedCalendars === "all" ? <span className="calendar-chip">{t({ key: "schedule.all" })}</span> : draft.includedCalendars.map(id => <button type="button" className="calendar-chip" key={id} onClick={() => removeCalendar(id)}>{connection?.calendars.find(value => value.id === id)?.label}<span aria-hidden="true"> ×</span></button>)}<button type="button" ref={calendarTrigger} aria-label={t({ key: "schedule.chooseIncluded" })} aria-expanded={calendarOpen} onClick={togglePanel}>+</button>{calendarOpen && <div className="included-popover"><strong>Google ({connection?.accountLabel})</strong>{connection?.calendars.map(calendar => <label key={calendar.id}><input type="checkbox" checked={draft.includedCalendars !== "all" && draft.includedCalendars.includes(calendar.id)} onChange={() => toggleCalendar(calendar.id, true)} />{calendar.label}</label>)}<button type="button" onClick={() => { if (panelCurrent()) onChange("includedCalendars", "all"); }}>{t({ key: "schedule.allCalendars" })}</button><button type="button" onClick={closeCalendars}>{t({ key: "schedule.close" })}</button></div>}</div></div><div className="availability-grid-scroll"><div className="availability-grid"><div className="availability-hours"><button type="button" disabled={start === 0} aria-label={t({ key: "schedule.earlier" })} onClick={() => shiftHours(-180)}>↑</button>{Array.from({ length: 17 }, (_, index) => <span key={index}>{index % 2 === 0 ? schedulingWall(start + index * 30, locale) : ""}</span>)}<button type="button" disabled={start === 930} aria-label={t({ key: "schedule.later" })} onClick={() => shiftHours(180)}>↓</button></div>{draft.weekly.map(day => <AvailabilityColumn key={day.day} day={day} start={start} onToggle={toggleCell} />)}</div></div><div className="availability-footer"><span><i />{t({ key: "schedule.available" })}</span><span><i />{t({ key: "schedule.unavailable" })}</span><label>{t({ key: "schedule.timeZone" })}<select aria-label={t({ key: "schedule.availabilityZone" })} value={draft.timezone} onChange={event => { if (active()) onChange("timezone", event.target.value); }}>{schedulingZones.map(zone => <option key={zone} value={zone}>{schedulingZone(zone, locale)}</option>)}</select></label></div><details className="availability-range-editor"><summary>{t({ key: "schedule.exactRanges" })}</summary><p>{t({ key: "schedule.rangeFormat" })}</p>{draft.weekly.map(day => <AvailabilityRanges key={day.day} day={day} current={active} onChange={update => changeDay(day.day, update)} />)}</details></div>;
}

// 기능 : 요일별 시간 버튼의 가용 표시와 키보드·포인터 선택을 제공한다.
function AvailabilityColumn({ day, start, onToggle }: { day: AvailabilityDay; start: number; onToggle: (day: AvailabilityDay, minute: number) => void }) {
  const { locale } = useLocale();
  const weekday = schedulingWeekday(day.day, locale);
  // 기능 : 시간 버튼에 날짜 없는 벽시계 범위와 현재 가용 상태를 연결한다.
  function renderCell(index: number) { const minute = start + index * 30; const active = availableRange(day, minute, minute + 30); const title = `${schedulingWall(minute, locale)} - ${schedulingWall(minute + 30, locale)}`; return <button type="button" key={minute} className={active ? "is-available" : ""} disabled={!!intervalIssue(day.ranges) || !!intervalIssue(day.excluded)} aria-label={`${weekday} ${title}`} aria-pressed={active} title={title} onClick={() => onToggle(day, minute)}><span aria-hidden="true">{active ? "×" : "+"}</span><i>{title}</i></button>; }
  return <div className="availability-column"><strong>{weekday}</strong>{Array.from({ length: 17 }, (_, index) => index).map(renderCell)}</div>;
}
