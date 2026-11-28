import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { bookingDateTitle, type BookingMonth } from "../model/booking-time";
// 기능 : 조회된 슬롯 선택은 화면 안내만 제공하며 예약·질문·확정 단계로 진행하지 않는다.
export function BookingSlots({ date, data, loading, error, onRetry, context }: { date: string | null; data?: BookingMonth; loading: boolean; error: Error | null; onRetry: () => void; context: string }) {
  const [selection, setSelection] = useState<{ start: number; context: string } | null>(null); const list = useRef<HTMLDivElement>(null); const heading = useRef<HTMLHeadingElement>(null); const slots = date ? data?.days[date] ?? [] : []; const outside = date && data && (date < data.minDate || date > data.maxDate);
  const selected = !loading && !error && selection?.context === context && slots.some(slot => slot.start === selection.start) ? selection.start : null;
  // 기능 : 실제 날짜 전환에서만 제목으로 초점을 옮겨 시계·시간대 갱신의 초점 탈취를 막는다.
  useEffect(function focusDate() { if (date) heading.current?.focus(); }, [date]);
  // 기능 : 날짜·시간대별 시간 목록은 처음부터 보이되 사용자 초점을 변경하지 않는다.
  useEffect(function resetScroll() { if (list.current) list.current.scrollTop = 0; }, [date, data?.zone]);
  return <section className="booking-slots" aria-label="Available times"><h2 ref={heading} tabIndex={-1}>{date ? bookingDateTitle(date) : "Select a date"}</h2>{error ? <div role="alert">{error.message}<button onClick={onRetry}>Retry available times</button></div> : loading ? <p role="status" className="booking-slots-loading"><RefreshCw size={17} />Loading</p> : !date ? <p>Select an available day to see times.</p> : !slots.length ? <p role="status">{outside ? "This date is outside the booking window." : "No available times for this date."}</p> : <div ref={list} className="booking-slot-list">{slots.map(slot => <button key={slot.start} data-slot-start={slot.start} aria-pressed={selected === slot.start} onClick={() => setSelection({ start: slot.start, context })}>{slot.label}{slots.some(other => other.start !== slot.start && other.label === slot.label) && <small>{slot.offset}</small>}</button>)}</div>}{selected !== null && <p role="status" className="booking-selection-note">Time preview selected. No booking has been made.</p>}</section>;
}
