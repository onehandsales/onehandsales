import { useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useAvailabilityCalendars } from "../hooks/use-availability-calendars";
import type { CalendarConnection, EventDraft, AvailabilityDay } from "../model/scheduling-types";
import { availableRange, intervalIssue, schedulingZones, toggleAvailability, wallDisplay, weekdayNames } from "../model/event-draft";
import { AvailabilityRanges } from "./availability-ranges";
type Props = { scope: PreviewScope; draft: EventDraft; connections: CalendarConnection[]; onChange: <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => void };
// 기능 : 포함 캘린더·주간 격자·시간대를 하나의 초안에 연결하고 외부 충돌 조회와 구분한다.
export function EventAvailability({ scope, draft, connections, onChange }: Props) {
  const query = useAvailabilityCalendars(scope, draft.connectionId);
  const [calendarOpen, setCalendarOpen] = useState(false); const [start, setStart] = useState(540); const connection = connections.find(value => value.id === draft.connectionId);
  const calendarTrigger = useRef<HTMLButtonElement>(null);
  // 기능 : 캘린더 선택기만 닫고 원래 열기 버튼으로 초점을 돌린다.
  function closeCalendars() { setCalendarOpen(false); calendarTrigger.current?.focus(); }
  // 기능 : 선택기의 Escape가 전체 유형 초안을 취소하지 않게 분리한다.
  function calendarKeyDown(event: KeyboardEvent) { if (calendarOpen && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeCalendars(); } }
  // 기능 : 선택기 밖으로 초점이 이동하면 열린 패널만 닫는다.
  function calendarBlur(event: FocusEvent) { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setCalendarOpen(false); }
  // 기능 : 명시 캘린더 선택을 All과 구분하며 마지막 항목 제거는 All로 복구한다.
  function toggleCalendar(id: string) { const selected = draft.includedCalendars === "all" ? [] : draft.includedCalendars; const next = selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id]; onChange("includedCalendars", next.length ? next : "all"); }
  // 기능 : 편집한 요일만 교체하고 다른 요일·캘린더·시간대를 보존한다.
  function changeDay(value: AvailabilityDay) { onChange("weekly", draft.weekly.map(day => day.day === value.day ? value : day)); }
  // 기능 : 유효한 구간에서만 30분 격자 조작을 초안에 반영한다.
  function toggleCell(day: AvailabilityDay, minute: number) { if (!intervalIssue(day.ranges) && !intervalIssue(day.excluded)) changeDay(toggleAvailability(day, minute)); }
  if (query.isPending) return <div className="availability-loading" role="status">Loading included calendars and availability…</div>;
  if (query.isError) return <p role="alert">{query.error.message}<button type="button" onClick={() => void query.refetch()}>Retry included calendars</button></p>;
  return <div className="event-availability"><p>Let people know when you’re available by setting your default availability. We'll ensure no double bookings happen by checking your connected calendar(s) for any events.</p><p className="scheduling-note">Local weekly availability only. External busy times are not loaded or checked.</p><div className="included-calendars"><span>Included calendars</span><div className="included-control" onKeyDown={calendarKeyDown} onBlur={calendarBlur}>{draft.includedCalendars === "all" ? <span className="calendar-chip">All</span> : draft.includedCalendars.map(id => <button type="button" className="calendar-chip" key={id} onClick={() => toggleCalendar(id)}>{connection?.calendars.find(value => value.id === id)?.label}<span aria-hidden="true"> ×</span></button>)}<button type="button" ref={calendarTrigger} aria-label="Choose included calendars" aria-expanded={calendarOpen} onClick={() => setCalendarOpen(!calendarOpen)}>+</button>{calendarOpen && <div className="included-popover"><strong>Google ({connection?.accountLabel})</strong>{connection?.calendars.map(calendar => <label key={calendar.id}><input type="checkbox" checked={draft.includedCalendars !== "all" && draft.includedCalendars.includes(calendar.id)} onChange={() => toggleCalendar(calendar.id)} />{calendar.label}</label>)}<button type="button" onClick={() => onChange("includedCalendars", "all")}>All calendars</button><button type="button" onClick={closeCalendars}>Close</button></div>}</div></div><div className="availability-grid-scroll"><div className="availability-grid"><div className="availability-hours"><button type="button" disabled={start === 0} aria-label="Earlier hours" onClick={() => setStart(Math.max(0, start - 180))}>↑</button>{Array.from({ length: 17 }, (_, index) => <span key={index}>{index % 2 === 0 ? wallDisplay(start + index * 30) : ""}</span>)}<button type="button" disabled={start === 930} aria-label="Later hours" onClick={() => setStart(Math.min(930, start + 180))}>↓</button></div>{draft.weekly.map(day => <AvailabilityColumn key={day.day} day={day} start={start} onToggle={toggleCell} />)}</div></div><div className="availability-footer"><span><i />Available</span><span><i />Unavailable</span><label>Timezone<select aria-label="Availability timezone" value={draft.timezone} onChange={event => onChange("timezone", event.target.value)}>{schedulingZones.map(zone => <option key={zone} value={zone}>{zone.split("/").at(-1)!.replaceAll("_", " ")}</option>)}</select></label></div><details className="availability-range-editor"><summary>Edit exact time ranges</summary><p>Local keyboard alternative. Use 24-hour HH:MM; 24:00 is allowed only as an end. Disabled days retain their inputs.</p>{draft.weekly.map(day => <AvailabilityRanges key={day.day} day={day} onChange={changeDay} />)}</details></div>;
}

// 기능 : 요일별 시간 버튼의 가용 표시와 키보드·포인터 선택을 제공한다.
function AvailabilityColumn({ day, start, onToggle }: { day: AvailabilityDay; start: number; onToggle: (day: AvailabilityDay, minute: number) => void }) {
  // 기능 : 시간 버튼에 날짜 없는 벽시계 범위와 현재 가용 상태를 연결한다.
  function renderCell(index: number) { const minute = start + index * 30; const active = availableRange(day, minute, minute + 30); const title = `${wallDisplay(minute)} - ${wallDisplay(minute + 30)}`; return <button type="button" key={minute} className={active ? "is-available" : ""} disabled={!!intervalIssue(day.ranges) || !!intervalIssue(day.excluded)} aria-label={`${weekdayNames[day.day]} ${title}`} aria-pressed={active} title={title} onClick={() => onToggle(day, minute)}><span aria-hidden="true">{active ? "×" : "+"}</span><i>{title}</i></button>; }
  return <div className="availability-column"><strong>{weekdayNames[day.day]}</strong>{Array.from({ length: 17 }, (_, index) => index).map(renderCell)}</div>;
}
