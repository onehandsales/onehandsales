import {useState, type MouseEvent} from 'react';
import {ArrowRight,File, X} from 'lucide-react';
// 기능 : 원본의 보고서 진입을 표시하고 승인된 비용 내보내기만 실제 목 경로에 연결한다.
export function LedgerOverviewReports({onExport,disabled}:{onExport():boolean;disabled:boolean}){
 const [show,setShow]=useState(true);
 // 기능 : 현재 진입이 수락될 때만 복귀 초점을 남겨 이전 보고서 제어의 초점 탈취를 막는다.
 function exportExpenses(event:MouseEvent<HTMLButtonElement>){if(!disabled&&onExport())event.currentTarget.focus();}
 return <aside className="ledger-overview-reports">{show&&<section className="ledger-quickbooks"><button className="ledger-promo-close" aria-label="Dismiss QuickBooks promotion" onClick={()=>setShow(false)}><X size={20}/></button><strong className="ledger-quickbooks-name"><span>qb</span> quickbooks.</strong><p>Sync your Bonsai invoices with your QuickBooks account.</p><button disabled title="External account connection is outside this preview">Connect Account <ArrowRight size={18}/></button></section>}<section><h2>Financial Reports</h2><button disabled title="Report file generation is outside this preview"><File size={16}/>Profit &amp; Loss Statement</button><button disabled title="Invoice export is outside this preview"><File size={16}/>Invoices CSV</button><button disabled={disabled} onClick={exportExpenses}><File size={16}/>Expenses CSV</button></section><section className="ledger-tax-promo"><h3>Save an average of $5,600 per year with Bonsai Tax</h3><p>Automate your tax deductions and stay up-to-date on your taxes owed.</p><button disabled title="Tax service is outside this preview">Start Free Trial <ArrowRight size={18}/></button></section></aside>;
}
