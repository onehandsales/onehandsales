import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { RefreshCw } from "lucide-react";
import type { BookingMonth } from "../model/booking-time";
import { schedulingDate, schedulingSlot } from "../model/scheduling-copy";
// 기능 : 현재 조회 슬롯의 표시 선택·Retry 소유 초점을 관리하며 예약은 생성하지 않는다.
export function BookingSlots({ date, data, loading, error, onRetry, context, current, canSelect }: { date: string | null; data?: BookingMonth; loading: boolean; error: Error | null; onRetry: () => void; context: string; current: () => boolean; canSelect: (start: number) => boolean }) {
  const { t, locale } = useLocale();
  const [selection, setSelection] = useState<{ start: number; context: string } | null>(null); const list = useRef<HTMLDivElement>(null); const heading = useRef<HTMLHeadingElement>(null); const status = useRef<HTMLDivElement>(null); const owned = useRef(false); const previous = useRef(date);
  const lastFocus = useRef<HTMLElement | null>(null);
  // 기능 : 조회로 사라지는 슬롯의 소유 초점을 기억한다.
  function rememberFocus(event: FocusEvent<HTMLElement>) { if (event.target instanceof HTMLElement) lastFocus.current = event.target; }
  const slots = date ? data?.days[date] ?? [] : []; const outside = date && data && (date < data.minDate || date > data.maxDate);
  const selected = !loading && !error && selection?.context === context && slots.some(slot => slot.start === selection.start) ? selection.start : null;
  // 기능 : 실제 날짜 변경만 소유 초점을 제목에 전달하고 시간대·시계·외부 초점은 보존한다.
  useEffect(function focusDate() { const changed = previous.current !== date; previous.current = date; if (!changed || !date || !current()) return; const active = document.activeElement; if (active === document.body || active?.closest(".booking-date-grid, .booking-slots")) heading.current?.focus(); });
  // 기능 : 현재 조회 Retry의 대기·재실패·복구에서만 소유 초점을 옮긴다.
  useEffect(function focusQuery() {
    if (!current()) { owned.current = false; return; }
    const active = document.activeElement; const inside = !!status.current?.contains(active);
    if (!inside && active !== document.body) { owned.current = false; return; }
    if (active === document.body && lastFocus.current && !lastFocus.current.isConnected) owned.current = true;
    if (!owned.current && !inside) return;
    const target = loading ? status.current : error ? status.current?.querySelector<HTMLButtonElement>("button") : heading.current;
    target?.focus(); if (!loading && !error) owned.current = false;
  });
  // 기능 : 현재 실패의 Retry만 시작하고 외부로 옮긴 초점은 예약하지 않는다.
  function retry() { if (!current() || loading || !error) return; owned.current = !!status.current?.contains(document.activeElement); onRetry(); }
  // 기능 : 날짜·시간대별 스크롤만 초기화하고 초점과 예약 원본은 변경하지 않는다.
  useEffect(function resetScroll() { if (list.current) list.current.scrollTop = 0; }, [date, data?.zone]);
  // 기능 : 이전 조회·날짜·문맥의 슬롯 선택은 저장하거나 표시하지 않는다.
  function select(start: number) { if (!loading && !error && canSelect(start)) setSelection({ start, context }); }
  const labels = data ? slots.map(slot => schedulingSlot(slot, data.zone, locale)) : [];
  return <section onFocusCapture={rememberFocus} className="booking-slots" aria-label={t({ key: "schedule.availableTimes" })}>
    <h2 ref={heading} tabIndex={-1}>{date ? schedulingDate(date, locale) : t({ key: "schedule.selectDate" })}</h2>
    {loading ? <div ref={status} tabIndex={-1} role="status" className="booking-slots-loading">
      <RefreshCw size={17} aria-hidden="true" />{t({ key: "common.loading" })}
    </div> : error ? <div ref={status} tabIndex={-1} role="alert">
      {locale === "en" ? error.message : t({ key: "schedule.timesError" })}
      <button type="button" onClick={retry}>{t({ key: "schedule.retryTimes" })}</button>
    </div> : !date ? <p>{t({ key: "schedule.selectDateHint" })}</p> : !slots.length ? <p role="status">{t({ key: outside ? "schedule.outside" : "schedule.noTimes" })}</p>
      : <div ref={list} className="booking-slot-list">{slots.map((slot, index) => <button type="button" key={slot.start}
        data-slot-start={slot.start} aria-pressed={selected === slot.start} onClick={() => select(slot.start)}>
        {labels[index]}{labels.some((label, candidate) => candidate !== index && label === labels[index]) && <small>{slot.offset}</small>}
      </button>)}</div>}
    {selected !== null && <p role="status" className="booking-selection-note">{t({ key: "schedule.selected" })}</p>}
  </section>;
}
