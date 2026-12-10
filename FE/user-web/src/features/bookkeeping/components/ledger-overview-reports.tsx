import {useRef,useState, type MouseEvent} from 'react';
import {ArrowRight,File, X} from 'lucide-react';
// 기능 : 원본 보고서 진입과 현재 안내의 닫기 초점을 표시하고 비용 내보내기를 연결한다.
export function LedgerOverviewReports({onExport,disabled,isCurrent}:{onExport():boolean;disabled:boolean;isCurrent():boolean}){
 const [show,setShow]=useState(true),promotion=useRef<HTMLElement>(null),heading=useRef<HTMLHeadingElement>(null);
 // 기능 : 현재 안내를 닫을 때 그 안의 초점만 유지되는 보고서 제목으로 옮긴다.
 function dismiss(){if(!isCurrent()||!promotion.current)return;const owned=promotion.current.contains(document.activeElement);setShow(false);if(owned)heading.current?.focus();}
 // 기능 : 현재 진입이 수락될 때만 복귀 초점을 남겨 이전 보고서 제어의 초점 탈취를 막는다.
 function exportExpenses(event:MouseEvent<HTMLButtonElement>){if(!disabled&&onExport())event.currentTarget.focus();}
 return <aside className="ledger-overview-reports">{show&&<section ref={promotion} className="ledger-quickbooks"><button className="ledger-promo-close" aria-label="Dismiss QuickBooks promotion" onClick={dismiss}><X size={20}/></button><strong className="ledger-quickbooks-name"><span>qb</span> quickbooks.</strong><p>Sync your Bonsai invoices with your QuickBooks account.</p><button disabled title="External account connection is currently unavailable.">Connect Account <ArrowRight size={18}/></button></section>}<section><h2 ref={heading} tabIndex={-1}>Financial Reports</h2><button disabled title="Report downloads are currently unavailable."><File size={16}/>Profit &amp; Loss Statement</button><button disabled title="Invoice export is currently unavailable."><File size={16}/>Invoices CSV</button><button disabled={disabled} onClick={exportExpenses}><File size={16}/>Expenses CSV</button></section><section className="ledger-tax-promo"><h3>Save an average of $5,600 per year with Bonsai Tax</h3><p>Automate your tax deductions and stay up-to-date on your taxes owed.</p><button disabled title="Tax services are currently unavailable.">Start Free Trial <ArrowRight size={18}/></button></section></aside>;
}
