import { formatDateOnly, formatInstant } from "@/lib/i18n/formatters";
import type { Locale } from "@/lib/i18n/locale";
import { wallDisplay } from "./event-draft";
import { bookingDateTitle, bookingOffset, bookingWall, type BookingSlot } from "./booking-time";

export const meetingLabels = { video: "schedule.video", phone: "schedule.phone", "in-person": "schedule.inPerson" } as const;

// 기능 : 달력의 일요일 시작을 그대로 두고 요일의 표시 언어만 바꾼다.
export function schedulingWeekday(day: number, locale: Locale) {
  return formatInstant(locale, Date.UTC(2024, 1, 4 + day), "UTC", { weekday: "short" });
}

// 기능 : 주간 시간표의 벽시계 분을 시간대로 변환하지 않고 읽기 좋은 시간으로 표시한다.
export function schedulingWall(minutes: number, locale: Locale) {
  return locale === "en" ? wallDisplay(minutes) :
    formatInstant(locale, Date.UTC(2024, 1, 4) + minutes * 60_000, "UTC", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

// 기능 : 날짜 전용 값은 기존 영문 표기 또는 해당 언어의 날짜 형식으로 표시한다.
export function schedulingDate(date: string, locale: Locale) {
  return locale === "en" ? bookingDateTitle(date) : formatDateOnly(locale, date, { weekday: "long", month: "long", day: "numeric" });
}

// 기능 : 캐시의 시각과 시간대를 그대로 사용해 날짜와 시각을 화면 언어로 표시한다.
export function schedulingSlot(slot: BookingSlot, zone: string, locale: Locale) {
  const start = formatInstant(locale, slot.start, zone, { hour: "numeric", minute: "2-digit", hour12: locale === "en" });
  const end = formatInstant(locale, slot.end, zone, { hour: "numeric", minute: "2-digit", hour12: locale === "en" });
  const offset = bookingOffset(bookingWall(slot.end, zone).offset);
  return slot.offset === offset ? `${start} - ${end}` : `${start} (${slot.offset}) - ${end} (${offset})`;
}

const zoneNames = {
  "Asia/Kuala_Lumpur": ["쿠알라룸푸르", "クアラルンプール", "Kuala Lumpur"],
  "Asia/Seoul": ["서울", "ソウル", "Seoul"],
  UTC: ["UTC", "UTC", "UTC"],
  "America/New_York": ["뉴욕", "ニューヨーク", "New York"],
  "Europe/London": ["런던", "ロンドン", "London"],
} as const;

// 기능 : 저장된 IANA 시간대 코드를 건드리지 않고 선택 목록에 도시 이름을 표시한다.
export function schedulingZone(zone: keyof typeof zoneNames, locale: Locale) {
  return zoneNames[zone][locale === "ko" ? 0 : locale === "ja" ? 1 : 2];
}

// 기능 : 편집기의 저장 및 검증 결과에서 지역별 안내를 선택한다.
export function schedulingError(error: string) {
  if (error.includes("event name")) return "schedule.errorEventName";
  if (error.includes("link name")) return "schedule.errorSlug";
  if (error.includes("duration")) return "schedule.errorDuration";
  if (error.includes("phone number") || error.includes("meeting location")) return "schedule.errorLocation";
  if (error.includes("connected account")) return "schedule.errorCalendar";
  if (error.includes("start/end times")) return "schedule.errorRanges";
  if (error.includes("overlap")) return "schedule.errorOverlap";
  if (error.includes("booking window")) return "schedule.errorWindow";
  if (error.includes("lead time")) return "schedule.errorLead";
  if (error.includes("HEX")) return "schedule.errorColor";
  return "schedule.error";
}
