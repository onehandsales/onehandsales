import {useRef,useState} from 'react';
import {CalendarDays,ChevronDown} from 'lucide-react';
import {Dialog} from '@/components/ui/dialog';
import {LedgerPeriod} from './ledger-period';
import {ledgerCurrencies,ledgerDate} from '../model/bookkeeping-values';
import type {LedgerCurrency,LedgerPeriod as Period} from '../model/bookkeeping-types';
// 기능 : 관찰된 기간·통화 진입과 입력 초안을 분리하고 취소 시 확정 조건을 유지한다.
export function OverviewPeriod({value,onApply}:{value:Period;onApply(value:Period,control:'range'|'currency'):void}) {
 const [open,setOpen]=useState(false);const trigger=useRef<HTMLButtonElement>(null);
 // 기능 : 기간 입력 확인은 검증된 값만 전달하고 닫기는 초안 전체를 폐기한다.
 function apply(period:Period){setOpen(false);onApply(period,'range');}
 return <div className="ledger-overview-period"><button ref={trigger} data-overview-period="range" onClick={()=>{trigger.current?.focus();setOpen(true);}}><CalendarDays size={22} aria-hidden="true"/>{ledgerDate(value.from)} <span>→</span> {ledgerDate(value.to)}<ChevronDown size={16} aria-hidden="true"/></button><select data-overview-period="currency" aria-label="Overview currency" value={value.currency} onChange={event=>onApply({...value,currency:event.target.value as LedgerCurrency},'currency')}>{ledgerCurrencies.map(currency=><option key={currency}>{currency}</option>)}</select>{open&&<Dialog className="ledger-period-dialog" title="Date Range" onClose={()=>setOpen(false)}><LedgerPeriod value={value} onApply={apply}/><button onClick={()=>setOpen(false)}>Cancel</button></Dialog>}</div>;
}
