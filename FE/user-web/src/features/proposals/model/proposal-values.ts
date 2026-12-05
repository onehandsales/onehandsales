import { copyProposalStyle } from "./proposal-style";
import type { Proposal, ProposalDraft } from "./proposal-types";
// 기능 : 파일은 불변 Blob 참조로 유지하며 문서의 변경 가능한 중첩 값을 깊게 복사한다.
export function copyProposal(row: Proposal): Proposal { return { ...row,acceptance:row.acceptance?{...row.acceptance,packageIds:[...row.acceptance.packageIds]}:null,deliveries:row.deliveries.map(item=>({...item})),style:copyProposalStyle(row.style), sections: row.sections.map(item=>({...item})), packages: row.packages.map(item=>({...item})), sender: {...row.sender}, recipient: {...row.recipient}, branding: {...row.branding, defaults: {...row.branding.defaults}} }; }
// 기능 : 생성 초안의 필수 입력을 고객/프로젝트 저장 전에 검증한다.
export function proposalDraftIssue(input: ProposalDraft) {
  if(!input.clientId) return "Choose a client.";
  if(input.clientId === "new" && (!input.clientName.trim() || input.clientName.trim().length>200)) return "Enter a client name of 1–200 characters.";
  if(input.clientId === "new" && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.clientEmail.trim()) || input.clientEmail.length>254)) return "Enter a valid client email.";
  if(!input.projectId) return "Choose a project.";
  if(input.projectId === "new" && (!input.projectName.trim() || input.projectName.trim().length>200)) return "Enter a project name of 1–200 characters.";
  if(input.clientId === "new" && input.projectId !== "new") return "A new client needs a new project.";
  return "";
}
// 기능 : 같은 고객 ID 재선택은 초안을 유지하고 다른 고객 선택만 종속 값을 초기화한다.
export function selectProposalClient(draft: ProposalDraft, clientId: string): ProposalDraft { return clientId === draft.clientId ? draft : { ...draft, clientId, clientName: "", clientEmail: "", projectId: "new", projectName: "" }; }
// 기능 : 같은 프로젝트 ID 재선택은 신규 프로젝트 입력을 지우지 않는다.
export function selectProposalProject(draft: ProposalDraft, projectId: string): ProposalDraft { return projectId === draft.projectId ? draft : { ...draft, projectId, projectName: "" }; }
// 기능 : 관찰된 문서 패키지의 최소 통화 단위를 표시용 합계로만 변환한다.
export function proposalAmount(row: Pick<Proposal,"packages"|"currency">) { return new Intl.NumberFormat("en-US",{style:"currency",currency:row.currency}).format(row.packages.reduce((sum,item)=>sum+item.amountMinor,0)/100); }

// 기능 : 제안서·프로젝트 내부 복귀 경로만 수용하고 외부·잘못된 값은 현재 목록으로 대체한다.
export function proposalReturnPath(value:unknown,fallback="/app/proposals"){return typeof value==="string"&&(/^\/app\/proposals(?:[?#]|$)/.test(value)||/^\/app\/projects(?:\/|[?#]|$)/.test(value))?value:fallback;}
