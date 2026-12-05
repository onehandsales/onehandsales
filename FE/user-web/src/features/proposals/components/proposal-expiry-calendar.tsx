import { useRef, useState } from "react";

// 기능 : 표시 월을 동기 갱신하고 닫힌 달력·이전 월의 날짜 선택을 거부한다.
export function ProposalExpiryCalendar({value,now,isCurrent,onChange}:{value:string;now:number;isCurrent():boolean;onChange(value:string):void}) {
  const [month,setMonth]=useState(()=>(value||new Date(now).toISOString().slice(0,10)).slice(0,7));const latest=useRef(month);
  const first=new Date(month+"-01T00:00:00Z");const offset=(first.getUTCDay()+6)%7;const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  // 기능 : 연속 월 이동은 마지막 표시 의도에서 시작하며 지원 연도를 벗어나지 않는다.
  function move(delta:number){if(!isCurrent())return;const next=new Date(latest.current+"-01T00:00:00Z");next.setUTCMonth(next.getUTCMonth()+delta);const candidate=next.toISOString().slice(0,7);if(candidate>="1900-01"&&candidate<="9998-12"){latest.current=candidate;setMonth(candidate);}}
  return <div className="proposal-calendar"><header><button type="button" aria-label="Previous expiration month" disabled={month==="1900-01"} onClick={()=>move(-1)}>←</button><strong>{new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric",timeZone:"UTC"}).format(first)}</strong><button type="button" aria-label="Next expiration month" disabled={month==="9998-12"} onClick={()=>move(1)}>→</button></header><div>{["Mo","Tu","We","Th","Fr","Sa","Su"].map(day=><small key={day}>{day}</small>)}{Array.from({length:offset},(_,i)=><span key={`blank${i}`}/>)}{Array.from({length:count},(_,i)=>{const date=`${month}-${String(i+1).padStart(2,"0")}`;return <button key={date} type="button" aria-label={date} aria-pressed={date===value} onClick={()=>{if(isCurrent()&&latest.current===month)onChange(date);}}>{i+1}</button>;})}</div></div>;
}
