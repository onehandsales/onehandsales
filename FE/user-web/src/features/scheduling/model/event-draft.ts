import type { AvailabilityDay, AvailabilityInterval, CalendarConnection, EventDraft } from "./scheduling-types";
export const schedulingZones = ["Asia/Kuala_Lumpur", "Asia/Seoul", "UTC", "America/New_York", "Europe/London"] as const;
export const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
// 기능 : 초안·저장본 사이에 가용 구간과 선택 ID 배열을 독립 복사한다.
export function copyEventDraft(draft: EventDraft): EventDraft { return { ...draft, advanced: { ...draft.advanced, before: { ...draft.advanced.before }, after: { ...draft.advanced.after }, reminders: draft.advanced.reminders.map(row => ({ ...row })) }, branding: { ...draft.branding, custom: { ...draft.branding.custom }, logo: draft.branding.logo ? { ...draft.branding.logo } : null }, includedCalendars: draft.includedCalendars === "all" ? "all" : [...draft.includedCalendars], weekly: draft.weekly.map(day => ({ ...day, ranges: day.ranges.map(value => ({ ...value })), excluded: day.excluded.map(value => ({ ...value })) })) }; }
// 기능 : 날짜 없는 벽시계 문자열을 분으로 바꾸며 잘못된 값과 자정 종료를 구분한다.
export function wallMinutes(value: string, end = false) { if (end && value === "24:00") return 1440; if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN; const [hour, minute] = value.split(":").map(Number); return hour! * 60 + minute!; }
// 기능 : 검증된 분을 날짜나 시간대 변환 없이 입력 문자열로 표시한다.
export function wallLabel(minutes: number) { return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`; }
// 기능 : 가용성 격자의 시간 안내를 원본의 12시간 형식으로 표시한다.
export function wallDisplay(minutes: number) { const hour = Math.floor(minutes / 60) % 24; return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`; }
// 기능 : 기본 입력과 선택 캘린더 관계를 검증하고 숨겨진 회의 입력은 제출하지 않는다.
export function eventDetailsIssue(draft: EventDraft, connections: CalendarConnection[]) {
  const connection = connections.find(value => value.id === draft.connectionId);
  if (!connection?.calendars.some(value => value.id === draft.calendarId)) return "Select a calendar belonging to the connected account.";
  if (!draft.name.trim() || draft.name.length > 160) return "Enter an event name of at most 160 characters.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug) || draft.slug.length > 100) return "Use a link name of 1–100 lowercase letters, numbers and single hyphens.";
  const duration = Number(draft.duration) * (draft.durationUnit === "hours" ? 60 : 1);
  if (!["minutes", "hours"].includes(draft.durationUnit) || !/^\d+(?:\.\d+)?$/.test(draft.duration) || !Number.isInteger(duration) || duration < 1 || duration > 1440) return "Enter a duration between 1 and 1,440 whole minutes.";
  if (!["video", "phone", "in-person"].includes(draft.meetingType)) return "Select a supported meeting type.";
  if (draft.meetingType !== "video" && !draft.location.trim()) return "Enter a phone number or meeting location.";
  if (draft.location.length > 500 || draft.description.length > 4000) return "Shorten the location or description.";
  return "";
}
// 기능 : 빈 값·역전·자정 초과·겹침을 실제 0시 시작과 구분해 검증한다.
export function intervalIssue(intervals: AvailabilityInterval[]) {
  const sorted = intervals.map(value => ({ start: wallMinutes(value.start), end: wallMinutes(value.end, true) })).sort((a, b) => a.start - b.start);
  if (sorted.some(value => !Number.isFinite(value.start) || !Number.isFinite(value.end) || value.start >= value.end)) return "Enter valid start/end times within one day; the end must follow the start.";
  if (sorted.some((value, index) => index > 0 && value.start < sorted[index - 1]!.end)) return "Time ranges must not overlap.";
  return "";
}
// 기능 : 주간 입력과 시간대·포함 캘린더의 유효 범위를 함께 검증한다.
export function availabilityIssue(draft: EventDraft, connections: CalendarConnection[]) {
  if (!schedulingZones.some(value => value === draft.timezone)) return "Select a supported timezone.";
  if (draft.weekly.length !== 7 || new Set(draft.weekly.map(day => day.day)).size !== 7 || draft.weekly.some(day => !Number.isInteger(day.day) || day.day < 0 || day.day > 6)) return "Review the seven weekdays.";
  const connection = connections.find(value => value.id === draft.connectionId);
  if (!connection || (draft.includedCalendars !== "all" && (!draft.includedCalendars.length || draft.includedCalendars.some(id => !connection.calendars.some(calendar => calendar.id === id))))) return "Select included calendars from this account.";
  for (const day of draft.weekly) { if (!day.enabled) continue; const issue = intervalIssue(day.ranges) || intervalIssue(day.excluded); if (issue) return `${weekdayNames[day.day]}: ${issue}`; if (!day.ranges.length) return `${weekdayNames[day.day]}: Add a range or disable the day.`; }
  return "";
}
// 기능 : 맞닿은 가용 구간을 계산용으로 합쳐 전체 길이를 검사하고 저장 구간 ID·순서와 제외 시간은 보존한다.
export function availableRange(day: AvailabilityDay, start: number, end: number) { return day.enabled && merged(day.ranges).some(value => wallMinutes(value.start) <= start && wallMinutes(value.end, true) >= end) && !day.excluded.some(value => wallMinutes(value.start) < end && wallMinutes(value.end, true) > start); }
// 기능 : 서로 닿거나 겹치는 격자 구간을 정규화해 중복 구간을 방지한다.
function merged(intervals: AvailabilityInterval[]) { const sorted = intervals.map(value => ({ ...value })).sort((a, b) => wallMinutes(a.start) - wallMinutes(b.start)); const result: AvailabilityInterval[] = []; for (const value of sorted) { const prior = result.at(-1); if (prior && wallMinutes(value.start) <= wallMinutes(prior.end, true)) prior.end = wallLabel(Math.max(wallMinutes(value.end, true), wallMinutes(prior.end, true))); else result.push(value); } return result; }
// 기능 : 선택한 30분 격자를 제외하거나 복원하며 다른 요일과 기존 구간을 보존한다.
export function toggleAvailability(day: AvailabilityDay, start: number): AvailabilityDay {
  const end = start + 30; const range = { id: crypto.randomUUID(), start: wallLabel(start), end: wallLabel(end) };
  if (availableRange(day, start, end)) return { ...day, excluded: merged([...day.excluded, range]) };
  const excluded: AvailabilityInterval[] = [];
  for (const value of day.excluded) { const a = wallMinutes(value.start); const b = wallMinutes(value.end, true); if (b <= start || a >= end) excluded.push(value); else { if (a < start) excluded.push({ ...value, end: wallLabel(start) }); if (b > end) excluded.push({ ...value, id: crypto.randomUUID(), start: wallLabel(end) }); } }
  return { ...day, enabled: true, ranges: merged([...day.ranges, range]), excluded };
}
// 기능 : 같은 캘린더 재선택은 초안을 보존하고 계정 변경에서만 종속 선택을 초기화한다.
export function changeDraftCalendar(draft: EventDraft, calendarId: string, connections: CalendarConnection[]): EventDraft { if (calendarId === draft.calendarId) return draft; const connection = connections.find(value => value.calendars.some(calendar => calendar.id === calendarId)); if (!connection) return draft; return { ...draft, calendarId, connectionId: connection.id, includedCalendars: connection.id === draft.connectionId ? draft.includedCalendars : "all" }; }
