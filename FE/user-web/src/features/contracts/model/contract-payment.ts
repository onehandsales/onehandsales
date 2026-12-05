import type { Contract, ContractBasics, ContractPayment, ContractPaymentDraft } from "./contract-types";
import { copyContractBasics } from "./contract-basics";
// 기능 : 관찰된 시급·날짜 샘플과 실제 빈 보증금 입력을 분리한다.
export function initialContractPayment(): ContractPaymentDraft { return {method:"hourly", currency:"USD", rate:"20.0", deposit:"", invoiceWhen:"end", days:"15", lateFee:"10", start:"2024-02-06", end:"2024-03-08", autoSend:true}; }
// 기능 : 날짜 rollover 없이 지원 범위의 실제 달력 날짜를 검사한다.
export function contractDate(value: string): number { if(!/^(19\d{2}|[2-9]\d{3})-\d{2}-\d{2}$/.test(value)||value.slice(0,4)==="9999") throw new Error("Enter a valid date between 1900 and 9998."); const timestamp=Date.parse(value+"T00:00:00Z"); if(!Number.isFinite(timestamp)||new Date(timestamp).toISOString().slice(0,10)!==value) throw new Error("Enter a valid date."); return timestamp; }
// 기능 : 소수 두 자리의 원시 입력을 정수 센트로 변환하고 빈 값과 실제 0을 구분한다.
export function contractMinor(value: string, label: string): number { if(!/^\d{1,9}(\.\d{1,2})?$/.test(value.trim())) throw new Error(`Enter ${label} with up to two decimal places.`); const [whole,fraction=""] = value.trim().split("."); return Number(whole)*100+Number(fraction.padEnd(2,"0")); }
// 기능 : 계약 지급 설정만 검증하며 청구 예정 표본을 시간 집계와 연결하지 않는다.
export function validateContractPayment(input: ContractPaymentDraft): ContractPayment {
  if(input.method!=="hourly"||input.currency!=="USD"||input.invoiceWhen!=="end") throw new Error("Choose the recorded hourly USD payment options.");
  const rateMinor=contractMinor(input.rate,"an hourly rate"); if(rateMinor<=0)throw new Error("Enter an hourly rate greater than zero.");
  if(!input.deposit.trim())throw new Error("Please fill in your deposit amount"); const depositMinor=contractMinor(input.deposit,"a deposit");
  if(!/^\d{1,3}$/.test(input.days)||Number(input.days)>365)throw new Error("Enter payment terms from 0 to 365 days.");
  if(!/^\d{1,3}(\.\d{1,2})?$/.test(input.lateFee)||Number(input.lateFee)>100)throw new Error("Enter a late fee from 0 to 100 percent.");
  if(contractDate(input.end)<contractDate(input.start))throw new Error("The end date must be on or after the start date.");
  return {method:"hourly",currency:"USD",rateMinor,depositMinor,invoiceWhen:"end",days:Number(input.days),lateFee:Number(input.lateFee),start:input.start,end:input.end,autoSend:input.autoSend,plannedAmountMinor:rateMinor};
}
// 기능 : 저장된 계약을 독립 복사로 제공하여 문서와 원본 간 가변 참조를 차단한다.
export function copyContract(row: Contract): Contract { return {...row,signature:row.signature?{...row.signature}:null,basics:copyContractBasics(row.basics),payment:{...row.payment},branding:{...row.branding,defaults:{...row.branding.defaults}}}; }
// 기능 : 원본에 보이는 구조화 본문을 값 snapshot으로 만들고 미수록 하단을 창작하지 않는다.
export function contractBody(b: ContractBasics, p: ContractPayment): string { const sender=b.throughCompany?`${b.companyName}, a California ${b.businessType}`:b.representative;return `This Contract is between ${b.clientName} (the "Client") and ${sender} (the "Designer").\nThe Contract is dated [the date both parties sign].\n\n1. WORK AND PAYMENT.\n1.1 Project. The Client is hiring the Designer to do the following: ${b.scopeText}\n\n1.2 Schedule. The Designer will begin work on ${p.start} and must finish the work by ${p.end}.\n\n1.3 Payment. The Client will pay the Designer a rate of $${(p.rateMinor/100).toFixed(2)} (USD) per hour. Deposit: $${(p.depositMinor/100).toFixed(2)}.\n\n1.4 Expenses. The Client will reimburse the Designer's expenses. Expenses do not need to be pre-approved by the Client.\n\n1.5 Invoices. The Designer will invoice the Client at the end of the project. The Client agrees to pay the amount owed within ${p.days} days of receiving the invoice. Payment after that date will incur a late fee of ${p.lateFee.toFixed(1)}% per month on the outstanding amount.\n\n1.6 Support. The Designer will not provide support for any deliverable once the Client accepts it, unless otherwise agreed in writing.\n\n2. OWNERSHIP AND LICENSES.\n2.1 Client Owns All Work Product.\n\nAdditional recorded contract sections are unavailable in this local preview.`; }

// 기능 : 날짜 검증 순서에 맞춰 실제 잘못된 지급 날짜 필드를 찾는다.
export function contractPaymentDateField(input: ContractPaymentDraft): string {
  try { contractDate(input.end); } catch { return "Contract end date"; }
  try { contractDate(input.start); } catch { return "Contract start date"; }
  return "Contract end date";
}
