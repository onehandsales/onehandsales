import {useEffect,useId,useRef,useState} from 'react';
import type {KeyboardEvent,MouseEvent} from 'react';
import type { LedgerData, LedgerPeriod } from '../model/bookkeeping-types';
import {ledgerMoney} from '../model/bookkeeping-values';
import {ledgerMonths} from '../model/ledger-overview';
// 기능 : 독립 정적 차트에는 외부 방문 제한을 추가하지 않는다.
function available(){return true;}
type ChartProps={data:LedgerData;period:LedgerPeriod;compact?:boolean;isCurrent?:()=>boolean};
// 기능 : 기간별 표시 인스턴스를 나눠 다른 기간·통화의 오래된 툴팁 선택을 폐기한다.
export function LedgerSummaryChart(props:ChartProps) {return <Chart key={`${props.period.from}:${props.period.to}:${props.period.currency}:${!!props.compact}`} {...props}/>;}
// 기능 : 공통 거래의 월별 손익과 읽기 전용 포인터·키보드 툴팁을 표시한다.
function Chart({data,period,compact=false,isCurrent=available}:ChartProps) {
 const live=useRef(true),selection=useRef<number|null>(null);
 // 기능 : StrictMode와 제거에서 이전 차트 이벤트의 수명을 정리한다.
 useEffect(function lifetime(){live.current=true;return()=>{live.current=false;};},[]);
 // 기능 : 실제 방문·조회가 유지되는 차트만 설명과 초점을 바꾼다.
 function current(){return live.current&&isCurrent();}
 // 기능 : 최신 월 선택을 동기 기록하여 이전 blur가 새 설명을 닫지 않게 한다.
 function select(index:number|null){if(!current())return;selection.current=index;setActive(index);}
 // 기능 : 포커스 진입은 한 개의 탭 진입점과 현재 설명을 함께 갱신한다.
 function focus(index:number){if(!current())return;setCursor(index);select(index);}
 // 기능 : 이탈한 월이 아직 설명을 소유할 때만 툴팁을 닫는다.
 function blur(index:number){if(current()&&selection.current===index)select(null);}
 const months=ledgerMonths(data,period).filter(row=>!compact||row.inPeriod),[active,setActive]=useState<number|null>(null),[cursor,setCursor]=useState(()=>months.findIndex(row=>row.month===period.from.slice(0,7))),tooltipId=useId();
 const incomes=months.map(row=>row.paidMinor+row.manualMinor),expenses=months.map(row=>-row.expenseMinor),profits=months.map(row=>row.profitMinor);
 const high=Math.max(100,...incomes,...profits),low=Math.min(0,...expenses,...profits), selected=active===null?null:months[active];
 // 기능 : 포인터 이탈은 초점 월의 설명을 유지하고 Escape로 닫힌 툴팁은 다시 열지 않는다.
 function handlePointerLeave(event:MouseEvent<HTMLDivElement>){if(!current())return;const focused=Array.from(event.currentTarget.querySelectorAll('.ledger-month-targets button')).findIndex(button=>button===document.activeElement);select(selection.current===null||focused<0?null:focused);}
 // 기능 : 월 좌표와 음수 비용 표시를 시각화에만 사용하고 원시 금액은 보존한다.
 function point(value:number,index:number){return {x:30+index*528/Math.max(1,months.length-1),y:170-(value-low)/(high-low)*140};}
 // 기능 : 월 양끝을 수평 접선으로 연결하여 관찰된 곡선을 근사하되 월별 원시값은 바꾸지 않는다.
 function curve(values:number[]){return values.map((value,index)=>{const p=point(value,index);if(index===0)return `M${p.x},${p.y}`;const prev=point(values[index-1]!,index-1),mid=(prev.x+p.x)/2;return `C${mid},${prev.y} ${mid},${p.y} ${p.x},${p.y}`;}).join(' ');}
 // 기능 : 표시용 월 이름은 UTC로 고정하고 여러 해에는 연도를 함께 표시한다.
 function label(month:string){return new Intl.DateTimeFormat('en-US',{month:'short',...(period.from.slice(0,4)!==period.to.slice(0,4)?{year:'2-digit' as const}:{}),timeZone:'UTC'}).format(new Date(`${month}-01T00:00:00Z`));}
 // 기능 : 현재 방문과 초점을 소유한 월만 키보드 이동·Escape 닫기를 실행한다.
 function keyboard(event:KeyboardEvent<HTMLButtonElement>,index:number){if(!current()||document.activeElement!==event.currentTarget)return;if(event.key==='Escape'){select(null);return;}const next=event.key==='ArrowRight'?Math.min(months.length-1,index+1):event.key==='ArrowLeft'?Math.max(0,index-1):event.key==='Home'?0:event.key==='End'?months.length-1:null;if(next!==null){event.preventDefault();event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();}}
 return <div className="ledger-chart" onMouseLeave={handlePointerLeave}><div className="ledger-chart-canvas"><svg viewBox="0 0 600 210" role="img" aria-label={`Income, expenses and profit from ${period.from} to ${period.to}; only the selected period and currency are included`}>
 {[30,65,100,135,170].map(y=><line key={y} x1="5" x2="585" y1={y} y2={y} stroke="#e5e9e3" strokeDasharray={y===170?undefined:'6 3'}/>)}
 <line x1="5" x2="585" y1={point(0,0).y} y2={point(0,0).y} stroke="#e5e9e3"/>
 <path d={curve(incomes)} stroke="#5aae31" strokeWidth="1.8" fill="none"/><path d={curve(expenses)} stroke="#d8b83e" strokeWidth="1.8" fill="none"/><path d={curve(profits)} stroke="#14251c" strokeWidth="1.8" fill="none"/>
 {months.filter((_,index)=>index%Math.ceil(months.length/6)===0).map(row=><text key={row.month} x={point(0,months.indexOf(row)).x} y="195" fill="#718776" textAnchor="middle" fontSize="9">{label(row.month).toUpperCase()}</text>)}
 {selected&&<circle cx={point(0,active!).x} cy={point(selected.profitMinor,active!).y} r="5" fill="white" stroke="#14251c" strokeWidth="1.8"/>}</svg>
 <div className="ledger-month-targets">{months.map((row,index)=><button key={row.month} type="button" tabIndex={cursor===index?0:-1} aria-label={`${label(row.month)} ${row.month} totals`} aria-describedby={active===index?tooltipId:undefined} onMouseEnter={()=>select(index)} onFocus={()=>focus(index)} onBlur={()=>blur(index)} onClick={()=>select(index)} onKeyDown={event=>keyboard(event,index)}/>)}</div>
 {selected&&<div id={tooltipId} role="tooltip" className="ledger-chart-tooltip" style={{left:`${Math.max(0,Math.min(65,active!/Math.max(1,months.length-1)*88-12))}%`}}><strong>{label(selected.month)} Totals</strong>{[['Paid',selected.paidMinor],['Other Income',selected.manualMinor],['Expenses',compact?-selected.expenseMinor:selected.expenseMinor],['Profit',selected.profitMinor]].map(([name,minor])=><div key={name}>{name}<span>{ledgerMoney(Number(minor),period.currency)}</span></div>)}{!selected.inPeriod&&<small>Outside selected period; no transactions included.</small>}</div>}
 </div><small>{ledgerMoney(low,period.currency)} — {ledgerMoney(high,period.currency)} · {period.currency}</small></div>;
}
