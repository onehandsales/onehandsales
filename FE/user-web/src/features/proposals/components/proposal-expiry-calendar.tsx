import { formatDateOnly, formatInstant } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { useRef, useState } from "react";

// 기능 : 표시 월을 동기 갱신하고 닫힌 달력·이전 월의 날짜 선택을 거부한다.
export function ProposalExpiryCalendar({value,now,isCurrent,onChange}:{value:string;now:number;isCurrent():boolean;onChange(value:string):void}) {
  const { t, locale } = useLocale();
  const [month,setMonth]=useState(()=>(value||new Date(now).toISOString().slice(0,10)).slice(0,7));const latest=useRef(month);
  const first=new Date(month+"-01T00:00:00Z");const offset=(first.getUTCDay()+6)%7;const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  // 기능 : 연속 월 이동은 마지막 표시 의도에서 시작하며 지원 연도를 벗어나지 않는다.
  function move(delta:number){if(!isCurrent())return;const next=new Date(latest.current+"-01T00:00:00Z");next.setUTCMonth(next.getUTCMonth()+delta);const candidate=next.toISOString().slice(0,7);if(candidate>="1900-01"&&candidate<="9998-12"){latest.current=candidate;setMonth(candidate);}}
  return <div className="proposal-calendar">
    <header>
      <button type="button" aria-label={t({ key: "proposalDelivery.prevMonth" })} disabled={month === "1900-01"} onClick={() => move(-1)}>←</button>
      <strong>{formatDateOnly(locale, month + "-01", { month: "long", year: "numeric" })}</strong>
      <button type="button" aria-label={t({ key: "proposalDelivery.nextMonth" })} disabled={month === "9998-12"} onClick={() => move(1)}>→</button>
    </header>
    <div>
      {Array.from({ length: 7 }, (_, day) => <small key={day}>{formatInstant(locale, Date.UTC(2024, 1, 5 + day), "UTC", { weekday: "short" })}</small>)}
      {Array.from({ length: offset }, (_, index) => <span key={`blank${index}`} />)}
      {Array.from({ length: count }, (_, index) => {
        const date = `${month}-${String(index + 1).padStart(2, "0")}`;
        return <button key={date} type="button" aria-label={locale === "en" ? date : formatDateOnly(locale, date, { dateStyle: "full" })}
          aria-pressed={date === value} onClick={() => { if (isCurrent() && latest.current === month) onChange(date); }}>{index + 1}</button>;
      })}
    </div>
  </div>;
}
