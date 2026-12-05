import {useId,useState} from 'react';
import {ChevronDown} from 'lucide-react';
import type {LedgerCurrency} from '../model/bookkeeping-types';
import type {LedgerGroup} from '../model/ledger-overview';
import {ledgerMoney} from '../model/bookkeeping-values';
// 기능 : 각 분류 그룹의 펼침을 독립적으로 소유하며 0원·미분류도 원본처럼 유지한다.
export function LedgerExpenseBreakdown({groups,currency,isCurrent}:{groups:LedgerGroup[];currency:LedgerCurrency;isCurrent():boolean}) {
 const [open,setOpen]=useState<Set<string>>(()=>new Set());const prefix=useId();
 // 기능 : 현재 방문의 그룹만 독립적으로 펼치며 이전 조회 이벤트는 거부한다.
 function toggle(id:string){if(!isCurrent())return;setOpen(previous=>{const next=new Set(previous);if(next.has(id))next.delete(id);else next.add(id);return next;});}
 return <div className="ledger-group-list">{groups.map((group,index)=><section key={group.id} data-ledger-group={group.id}><button className="ledger-group-toggle" aria-label={`${group.name} expense breakdown`} aria-expanded={open.has(group.id)} aria-controls={`${prefix}-${index}`} aria-describedby={`${prefix}-${index}-ratio ${prefix}-${index}-amount`} onClick={()=>toggle(group.id)}><span className="ledger-ratio"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="#e8ebe8" strokeWidth="3"/><circle cx="20" cy="20" r="18" fill="none" stroke="#1a9e00" strokeWidth="3" pathLength="100" strokeDasharray={`${group.percent} 100`} transform="rotate(-90 20 20)"/></svg><small id={`${prefix}-${index}-ratio`}>{group.percentLabel}%</small></span><span>{group.name} <ChevronDown size={14} aria-hidden="true"/></span><strong id={`${prefix}-${index}-amount`}>{ledgerMoney(group.minor,currency)}</strong></button><div id={`${prefix}-${index}`} hidden={!open.has(group.id)} className="ledger-group-details">{group.categories.length?group.categories.map(category=><div key={category.id} data-ledger-category={category.id}><span>{category.name}</span><span className="ledger-category-bar" aria-hidden="true"><i style={{width:`${category.percent}%`,background:category.color}}/></span><span>{ledgerMoney(category.minor,currency)}</span></div>):<p>{group.id==='UNCATEGORIZED'?'Expenses without an available category.':'No categories in this group in the current preview.'}</p>}</div></section>)}</div>;
}
