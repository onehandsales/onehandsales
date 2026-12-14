import { formatDateOnly, formatNumber } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { schedulingWeekday, schedulingZone } from "../model/scheduling-copy";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { bookingCalendar, bookingZones, type BookingMonth } from "../model/booking-time";
// 기능 : 월간 날짜의 실제 슬롯 유무·선택·로딩을 구분하고 키보드 가능한 날짜 버튼을 제공한다.
export function BookingCalendar({ month, date, zone, data, loading, onMonth, onDate, onZone }: { month: string; date: string | null; zone: string; data?: BookingMonth; loading: boolean; onMonth: (delta: number) => void; onDate: (date: string) => void; onZone: (zone: string) => void }) {
  const { t, locale } = useLocale();
  const title = formatDateOnly(locale, month + "-01", { month: "long", year: "numeric" });
  return <section className="booking-calendar" aria-label={t({ key: "schedule.calendar" })}>
    <header>
      <button type="button" aria-label={t({ key: "schedule.previousMonth" })} disabled={month <= (data?.minDate.slice(0, 7) ?? "2000-01")} onClick={() => onMonth(-1)}>
        <ChevronLeft aria-hidden="true" />
      </button>
      <h2>{title}</h2>
      <button type="button" aria-label={t({ key: "schedule.nextMonth" })} disabled={month >= (data?.maxDate.slice(0, 7) ?? "2100-12")} onClick={() => onMonth(1)}>
        <ChevronRight aria-hidden="true" />
      </button>
    </header>
    <div className="booking-weekdays">{Array.from({ length: 7 }, (_, day) => <strong key={day}>{schedulingWeekday(day, locale)}</strong>)}</div>
    <div className="booking-date-grid">
      {bookingCalendar(month).map((value, index) => value ? <button type="button" key={value}
        data-booking-date={value} aria-label={locale === "en" ? value : formatDateOnly(locale, value, { dateStyle: "full" })}
        aria-pressed={value === date} disabled={loading || !data?.days[value]?.length} data-available={!!data?.days[value]?.length} onClick={() => onDate(value)}>
        {formatNumber(locale, Number(value.slice(-2)), { minimumIntegerDigits: 2 })}
      </button> : <span key={`blank-${index}`} />)}
    </div>
    {loading && <p role="status" className="booking-days-loading"><RefreshCw size={17} aria-hidden="true" />{t({ key: "schedule.daysLoading" })}</p>}
    {!loading && data && Object.keys(data.days).length === 0 && <p role="status">{t({ key: "schedule.noDays" })}</p>}
    <label className="booking-zone">{t({ key: "schedule.timeZone" })}
      <select aria-label={t({ key: "schedule.bookingZone" })} value={zone} onChange={event => onZone(event.target.value)}>
        {bookingZones.map(value => <option key={value} value={value}>{schedulingZone(value, locale)}</option>)}
      </select>
    </label>
  </section>;
}
