import type { Proposal } from "./proposal-types";
export type ProposalExpiry={kind:"none"}|{kind:"date";date:string}|{kind:"days";days:number};
export type ProposalEmailDraft={to:string;subject:string;body:string;expiration:ProposalExpiry};
export type ProposalDelivery={id:string;sentAt:number;mode:"mock-email";to:string;subject:string;body:string;expirationDate:string|null;brandColor:string;brandName:"bonsai"};
// 기능 : 날짜 문자열을 UTC로 엄격 검증해 잘못된 날짜의 자동 이월을 막는다.
export function proposalDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error("Enter a valid date (YYYY-MM-DD).");const date=new Date(value+"T00:00:00.000Z");if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value||value<"1900-01-01"||value>"9998-12-31")throw new Error("Enter a valid date from 1900 to 9998.");return value;}
// 기능 : 상대 일수는 주입 시계의 UTC 날짜에 더하고 이미 저장된 날짜는 유지한다.
export function resolveProposalExpiry(value:ProposalExpiry,now:number):string|null{if(value.kind==="none")return null;if(value.kind==="date")return proposalDate(value.date);if(value.kind!=="days"||![7,14,30,60,90].includes(value.days))throw new Error("Choose a supported expiration period.");const base=new Date(new Date(now).toISOString().slice(0,10)+"T00:00:00Z");base.setUTCDate(base.getUTCDate()+value.days);return proposalDate(base.toISOString().slice(0,10));}
// 기능 : 문서 만료의 목 날짜 경계만 계산하며 공유 링크 상태를 추정하지 않는다.
export function proposalExpired(date:string|null,now:number){return date!==null&&now>=new Date(proposalDate(date)+"T00:00:00Z").getTime()+86400000;}
// 기능 : 날짜 표시가 실행 컴퓨터 시간대에 따라 하루 이동하지 않게 한다.
export function proposalDateLabel(date:string|null){return date?new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z")):"No Expiration Date";}
// 기능 : 새 발송 모달은 저장 문서 수신자와 마지막 성공 메일 값을 독립 초안으로 복사한다.
export function proposalEmailDraft(row:Proposal):ProposalEmailDraft{const last=row.deliveries.at(-1);return {to:row.recipient.email,subject:last?.subject??`${row.sender.name} sent you a proposal "${row.title}"`,body:last?.body??`Please review my proposal "${row.title}".\n\nI'm truly excited to be working with you and look forward to your response. Please email me at ${row.sender.email} with any questions.\n\nAll the best,\n${row.sender.name}`,expiration:row.expirationDate?{kind:"date",date:row.expirationDate}:last?{kind:"none"}:{kind:"days",days:14}};}
// 기능 : 고정 수신자·제목·본문과 실제 목 발송 시 만료를 검증한다.
export function validateProposalEmail(row:Proposal,input:ProposalEmailDraft,now:number){if(input.to!==row.recipient.email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to))throw new Error("The proposal recipient is unavailable.");if(!input.subject.trim()||input.subject.length>300||!input.body.trim()||input.body.length>10000)throw new Error("Enter a subject (1–300 characters) and message (1–10000 characters).");const date=resolveProposalExpiry(input.expiration,now);if(proposalExpired(date,now))throw new Error("Choose an expiration date that has not passed.");return date;}
