import { displayLedgerDate } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import {useRef,useState} from 'react';
import {CalendarDays,ChevronDown} from 'lucide-react';
import {Dialog} from '@/components/ui/dialog';
import {LedgerPeriod} from './ledger-period';
import {ledgerCurrencies} from '../model/bookkeeping-values';
import type {LedgerCurrency,LedgerPeriod as Period} from '../model/bookkeeping-types';
import {useBookkeepingEntry} from '../hooks/use-bookkeeping-entry';
// 기능 : 기간 열기별 초안·닫기를 구분하고 이전 방문의 제어와 초점 이동을 거부한다.
export function OverviewPeriod({value,onApply}:{value:Period;onApply(value:Period,control:'range'|'currency'):void}) {
  const { t, locale } = useLocale();
 const [open,setOpen]=useState(false);const trigger=useRef<HTMLButtonElement>(null),entry=useBookkeepingEntry(),life=useRef({open:false,cycle:0}),cycle=life.current.cycle;
 // 기능 : 열린 현재 기간 초안만 변경·확정·취소할 수 있다.
 function current(){return entry.isCurrent()&&life.current.open&&life.current.cycle===cycle;}
 // 기능 : 같은 열기 이벤트의 중복 실행을 차단하고 복귀 초점을 고정한다.
 function show(){if(!entry.isCurrent()||life.current.open||cycle!==life.current.cycle)return;life.current={open:true,cycle:cycle+1};trigger.current?.focus();setOpen(true);}
 // 기능 : 현재 창만 닫고 이전 Cancel이 새 창에 적용되지 않게 수명을 폐기한다.
 function close(){if(!current())return;life.current={open:false,cycle:cycle+1};setOpen(false);}
 // 기능 : 기간 입력 확인은 검증된 값만 전달하고 닫기는 초안 전체를 폐기한다.
 function apply(period:Period){if(!current())return;close();onApply(period,'range');}
 return <div className="ledger-overview-period"><button ref={trigger} data-overview-period="range" onClick={show}><CalendarDays size={22} aria-hidden="true"/>{displayLedgerDate(locale, value.from)} <span>→</span> {displayLedgerDate(locale, value.to)}<ChevronDown size={16} aria-hidden="true"/></button><select data-overview-period="currency" aria-label={t({ key: "ledger.overviewCurrency" })} value={value.currency} onChange={event=>{if(entry.isCurrent())onApply({...value,currency:event.target.value as LedgerCurrency},'currency');}}>{ledgerCurrencies.map(currency=><option key={currency}>{currency}</option>)}</select>{open&&<Dialog className="ledger-period-dialog" title={t({ key: "ledger.period" })} onClose={close}><LedgerPeriod value={value} onApply={apply} current={current}/><button onClick={close}>{t({ key: "ledger.cancel" })}</button></Dialog>}</div>;
}
