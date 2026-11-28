import { availableRange, schedulingZones } from "./event-draft";
import { settingMinutes } from "./event-settings";
import type { EventDraft } from "./scheduling-types";
export const bookingZones = schedulingZones;
const minute = 60_000; const dayMs = 86_400_000;
const formatters = new Map<string, Intl.DateTimeFormat>();
export type BookingSlot = { start: number; end: number; label: string; offset: string };
export type BookingMonth = { month: string; zone: string; asOf: number; minDate: string; maxDate: string; days: Record<string, BookingSlot[]> };
// 기능 : 실제 존재하는 날짜 문자열만 허용하고 시간대 없는 날짜 계산 범위를 한정한다.
export function validBookingDate(value: string) { if (!/^(20\d{2}|2100)-\d{2}-\d{2}$/.test(value)) return false; const instant = Date.parse(`${value}T00:00:00Z`); return Number.isFinite(instant) && new Date(instant).toISOString().slice(0, 10) === value; }
// 기능 : 월 이동·일수 계산은 날짜 전용 UTC 산술로 실행한다.
export function addBookingDays(date: string, count: number) { return new Date(Date.parse(`${date}T00:00:00Z`) + count * dayMs).toISOString().slice(0, 10); }
// 기능 : epoch를 지정 시간대의 날짜·분·오프셋으로 분리하고 브라우저 기본 시간대에 의존하지 않는다.
export function bookingWall(instant: number, zone: string) {
  if (!bookingZones.includes(zone as typeof bookingZones[number])) throw new Error("Unsupported booking time zone.");
  let formatter = formatters.get(zone); if (!formatter) { formatter = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); formatters.set(zone, formatter); }
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(part => [part.type, part.value])); const date = `${parts.year}-${parts.month}-${parts.day}`; const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  return { date, minutes, offset: (Date.parse(`${date}T00:00:00Z`) + minutes * minute - Math.floor(instant / minute) * minute) / minute };
}
// 기능 : 현지 날짜 주변 오프셋 후보를 대조하여 DST gap은 0개, fold는 서로 다른 epoch 두 개로 돌려준다.
export function wallInstants(date: string, minutes: number, zone: string) {
  const naive = Date.parse(`${date}T00:00:00Z`) + minutes * minute; const offsets = new Set([-dayMs, 0, dayMs].map(delta => bookingWall(naive + delta, zone).offset));
  return [...offsets].map(offset => naive - offset * minute).filter(instant => { const wall = bookingWall(instant, zone); return wall.date === date && wall.minutes === minutes; }).sort((a, b) => a - b);
}
// 기능 : 실제 경과 시간과 전후 버퍼가 같은 현지 날짜의 가용성 안에 드는지 검사한다.
function fits(draft: EventDraft, start: number, duration: number, before: number, after: number) {
  const origin = bookingWall(start, draft.timezone); const first = start - before * minute; const end = start + (duration + after) * minute; const a = bookingWall(first, draft.timezone); const b = bookingWall(end - 1, draft.timezone);
  if (a.date !== origin.date || b.date !== origin.date) return false;
  const weekday = new Date(`${origin.date}T00:00:00Z`).getUTCDay(); const day = draft.weekly.find(value => value.day === weekday); if (!day?.enabled) return false;
  if (a.offset === b.offset) return availableRange(day, a.minutes, b.minutes + 1);
  // 이유 : DST 전환 구간에서는 벽시계 차이가 실제 길이와 다르므로 존재하는 각 분의 가용성을 확인한다.
  for (let instant = first; instant < end; instant += minute) { const wall = bookingWall(instant, draft.timezone); if (wall.date !== origin.date || !availableRange(day, wall.minutes, wall.minutes + 1)) return false; }
  return true;
}
// 기능 : 반복 시각을 구분할 수 있도록 숫자 UTC 오프셋을 표시한다.
export function bookingOffset(offset: number) { return `UTC${offset >= 0 ? "+" : "−"}${String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0")}:${String(Math.abs(offset) % 60).padStart(2, "0")}`; }
// 기능 : 저장 설정과 주입 시계로 한 달의 읽기 전용 슬롯을 계산하며 예약 레코드는 생성하지 않는다.
export function calculateBookingMonth(draft: EventDraft, month: string, zone: string, now: number): BookingMonth {
  if (!/^\d{4}-\d{2}$/.test(month) || !validBookingDate(`${month}-01`)) throw new Error("Invalid booking month.");
  bookingWall(now, zone); const today = bookingWall(now, draft.timezone).date; const last = addBookingDays(today, Number(draft.advanced.horizonDays));
  const until = wallInstants(addBookingDays(last, 1), 0, draft.timezone)[0]!; const result: BookingMonth = { month, zone, asOf: now, minDate: [bookingWall(now, zone).date, "2000-01-01"].sort().at(-1)!, maxDate: [bookingWall(until - 1, zone).date, "2100-12-31"].sort()[0]!, days: {} };
  const first = `${month}-01`; const next = new Date(`${first}T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + 1); const stop = addBookingDays(next.toISOString().slice(0, 10), 2);
  const duration = Number(draft.duration) * (draft.durationUnit === "hours" ? 60 : 1); const lead = settingMinutes(draft.advanced.lead, draft.advanced.leadUnit);
  const before = draft.advanced.before.enabled ? settingMinutes(draft.advanced.before.value, draft.advanced.before.unit) : 0; const after = draft.advanced.after.enabled ? settingMinutes(draft.advanced.after.value, draft.advanced.after.unit) : 0;
  const display = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true });
  for (let date = addBookingDays(first, -2); date < stop; date = addBookingDays(date, 1)) {
    if (date < today || date > last) continue; const day = draft.weekly.find(value => value.day === new Date(`${date}T00:00:00Z`).getUTCDay()); if (!day?.enabled) continue;
    for (let localMinute = 0; localMinute < 1440; localMinute += 30) for (const start of wallInstants(date, localMinute, draft.timezone)) {
      if (start < now + lead * minute || !fits(draft, start, duration, before, after)) continue;
      const wall = bookingWall(start, zone); if (!wall.date.startsWith(`${month}-`)) continue;
      const end = start + duration * minute; const endOffset = bookingWall(end, zone).offset; const changed = endOffset !== wall.offset; const slot = { start, end, label: `${display.format(start)}${changed ? ` (${bookingOffset(wall.offset)})` : ""} - ${display.format(end)}${changed ? ` (${bookingOffset(endOffset)})` : ""}`, offset: bookingOffset(wall.offset) };
      (result.days[wall.date] ??= []).push(slot);
    }
  }
  for (const slots of Object.values(result.days)) slots.sort((a, b) => a.start - b.start);
  return result;
}
// 기능 : 월간 달력은 일요일 시작의 빈 칸과 실제 날짜를 반환한다.
export function bookingCalendar(month: string) { const first = new Date(`${month}-01T00:00:00Z`); const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate(); return [...Array<string | null>(first.getUTCDay()).fill(null), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`)]; }
// 기능 : 월 이전/다음을 날짜 문자열로 계산한다.
export function shiftBookingMonth(month: string, delta: number) { const date = new Date(`${month}-01T00:00:00Z`); date.setUTCMonth(date.getUTCMonth() + delta); return date.toISOString().slice(0, 7); }
// 기능 : 공개 선택 날짜의 제목을 원본처럼 영문 서수로 표시한다.
export function bookingDateTitle(date: string) { const value = new Date(`${date}T00:00:00Z`); const day = value.getUTCDate(); const suffix = day % 100 >= 11 && day % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[day % 10] ?? "th"); return `${new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long" }).format(value)} ${day}${suffix} ${new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long" }).format(value)}`; }
