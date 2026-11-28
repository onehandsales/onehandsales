import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { bookingDateTitle, type BookingMonth } from "../model/booking-time";
// 기능 : 조회된 슬롯 선택은 화면 안내만 제공하며 예약·질문·확정 단계로 진행하지 않는다.
export function BookingSlots({ date, data, loading, error, onRetry }: { date: string | null; data?: BookingMonth; loading: boolean; error: Error | null; onRetry: () => void }) {
  const [selected, setSelected] = useState<number | null>(null); const heading = useRef<HTMLHeadingElement>(null); const slots = date ? data?.days[date] ?? [] : []; const outside = date && data && (date < data.minDate || date > data.maxDate);
  // 기능 : 날짜 전환 후 새 시간 목록 제목으로 초점을 옮기고 내부 스크롤을 초기화한다.
  useEffect(function focusDate() { if (date) heading.current?.focus(); }, [date]);
  return <section className="booking-slots" aria-label="Available times"><h2 ref={heading} tabIndex={-1}>{date ? bookingDateTitle(date) : "Select a date"}</h2>{error ? <div role="alert">{error.message}<button onClick={onRetry}>Retry available times</button></div> : loading ? <p role="status" className="booking-slots-loading"><RefreshCw size={17} />Loading</p> : !date ? <p>Select an available day to see times.</p> : !slots.length ? <p role="status">{outside ? "This date is outside the booking window." : "No available times for this date."}</p> : <div className="booking-slot-list">{slots.map(slot => <button key={slot.start} data-slot-start={slot.start} aria-pressed={selected === slot.start} onClick={() => setSelected(slot.start)}>{slot.label}{slots.some(other => other.start !== slot.start && other.label === slot.label) && <small>{slot.offset}</small>}</button>)}</div>}{selected !== null && <p role="status" className="booking-selection-note">Time preview selected. No booking has been made.</p>}</section>;
}
