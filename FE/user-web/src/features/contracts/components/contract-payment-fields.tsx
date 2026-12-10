import type { ContractPaymentDraft } from "../model/contract-types";
type Props = {draft: ContractPaymentDraft; onChange(update: (value: ContractPaymentDraft) => ContractPaymentDraft): void; error: string};
// 기능 : 지급 초안의 빈 값·0·단위와 원본의 보증금 안내·오류를 분리해 표시한다.
export function ContractPaymentFields({draft,onChange,error}: Props) {
  // 기능 : 지급 입력 하나만 교체하고 나머지 종속 입력을 보존한다.
  function change<K extends keyof ContractPaymentDraft>(key:K,value:ContractPaymentDraft[K]){onChange(current=>({...current,[key]:value}));}
  return <div className="contract-sentences contract-payment-fields">
    <p>The Client will pay <select aria-label="Contract payment method" value={draft.method} onChange={event=>change("method",event.target.value)}><option value="hourly">an hourly rate</option></select> of $<input aria-label="Contract hourly rate" inputMode="decimal" value={draft.rate} onChange={event=>change("rate",event.target.value)}/><select aria-label="Contract currency" value={draft.currency} onChange={event=>change("currency",event.target.value)}><option>USD</option></select>.</p>
    <p>Before work starts, the Client will pay me a deposit of <span className="contract-deposit">{error.includes("deposit")&&<span className="contract-deposit-error">{error}</span>}$<input aria-label="Contract deposit" inputMode="decimal" placeholder="1,000" value={draft.deposit} onChange={event=>change("deposit",event.target.value)}/></span>. For the remaining amount, I'll invoice them <select aria-label="Contract invoice timing" value={draft.invoiceWhen} onChange={event=>change("invoiceWhen",event.target.value)}><option value="end">at the end of the project</option></select>.</p>
    <p>The Client has <input aria-label="Contract payment days" inputMode="numeric" value={draft.days} onChange={event=>change("days",event.target.value)}/> day(s) to pay invoices.<br/>Late payments incur a fee of <input aria-label="Contract late fee" inputMode="decimal" value={draft.lateFee} onChange={event=>change("lateFee",event.target.value)}/>% per month.</p>
    <p>This contract will start on <input aria-label="Contract start date" type="date" min="1900-01-01" max="9998-12-31" value={draft.start} onChange={event=>change("start",event.target.value)}/> and will end <strong>on a specific date</strong>.</p>
    <p>This contract will end on <input aria-label="Contract end date" type="date" min="1900-01-01" max="9998-12-31" value={draft.end} onChange={event=>change("end",event.target.value)}/>.</p>
    <p>If either party ends the contract early, the Client will pay a <strong>pro-rated amount for the time worked</strong>.</p>
  </div>;
}
// 기능 : 청구 예정 표시는 목 설정으로만 보관하며 실제 청구서·예약을 만들지 않는다.
export function ContractInvoiceFields({draft,onChange}: Omit<Props,"error">) { return <div className="contract-invoice-fields"><p>Invoices are created automatically. Select below whether you’d like us to send them on your behalf.</p><label><input role="switch" type="checkbox" aria-label="Schedule contract invoices" checked={draft.autoSend} onChange={event=>{const checked=event.target.checked;onChange(current=>({...current,autoSend:checked}));}}/>Schedule my invoices to send automatically on my behalf</label><div className="contract-invoice-planned"><strong>① Invoice: Hourly Rate <span>for ${Number(draft.rate).toFixed(2)}</span></strong><span>will be issued on {draft.end}</span></div></div>; }
