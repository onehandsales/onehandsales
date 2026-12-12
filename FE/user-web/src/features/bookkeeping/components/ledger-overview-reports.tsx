import { useLocale } from "@/lib/i18n/use-locale";
import {useRef,useState, type MouseEvent} from 'react';
import {ArrowRight,File, X} from 'lucide-react';
// 기능 : 원본 보고서 진입과 현재 안내의 닫기 초점을 표시하고 비용 내보내기를 연결한다.
export function LedgerOverviewReports({onExport,disabled,isCurrent}:{onExport():boolean;disabled:boolean;isCurrent():boolean}){
 const { t } = useLocale();
 const [show,setShow]=useState(true),promotion=useRef<HTMLElement>(null),heading=useRef<HTMLHeadingElement>(null);
 // 기능 : 현재 안내를 닫을 때 그 안의 초점만 유지되는 보고서 제목으로 옮긴다.
 function dismiss(){if(!isCurrent()||!promotion.current)return;const owned=promotion.current.contains(document.activeElement);setShow(false);if(owned)heading.current?.focus();}
 // 기능 : 현재 진입이 수락될 때만 복귀 초점을 남겨 이전 보고서 제어의 초점 탈취를 막는다.
 function exportExpenses(event:MouseEvent<HTMLButtonElement>){if(!disabled&&onExport())event.currentTarget.focus();}
 return <aside className="ledger-overview-reports">{show&&<section ref={promotion} className="ledger-quickbooks"><button className="ledger-promo-close" aria-label={t({ key: "ledger.dismissQuick" })} onClick={dismiss}><X size={20}/></button><strong className="ledger-quickbooks-name">{t({ key: "ledger.bankInfo" })}</strong><p>{t({ key: "ledger.quickHelp" })}</p><button disabled title={t({ key: "ledger.externalSoon" })}>{t({ key: "ledger.connectAccount" })} <ArrowRight size={18}/></button></section>}<section><h2 ref={heading} tabIndex={-1}>{t({ key: "ledger.financialReports" })}</h2><button disabled title={t({ key: "ledger.reportSoon" })}><File size={16}/>{t({ key: "ledger.profitStatement" })}</button><button disabled title={t({ key: "ledger.invoiceExportSoon" })}><File size={16}/>{t({ key: "ledger.invoiceCsv" })}</button><button disabled={disabled} onClick={exportExpenses}><File size={16}/>{t({ key: "ledger.expenseCsv" })}</button></section><section className="ledger-tax-promo"><h3>{t({ key: "ledger.taxInfo" })}</h3><p>{t({ key: "ledger.taxSoon" })}</p><button disabled title={t({ key: "ledger.taxSoon" })}>{t({ key: "ledger.freeTrial" })} <ArrowRight size={18}/></button></section></aside>;
}
