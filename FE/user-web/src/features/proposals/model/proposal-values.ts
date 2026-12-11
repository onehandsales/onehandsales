import { copyProposalStyle } from "./proposal-style";
import { formatMoney } from "@/lib/i18n/formatters";
import type { Locale } from "@/lib/i18n/locale";
import type { Proposal, ProposalDraft, ProposalItemDraft } from "./proposal-types";
// 기능 : 파일은 불변 Blob 참조로 유지하며 문서의 변경 가능한 중첩 값을 깊게 복사한다.
export function copyProposal(row: Proposal): Proposal { return { ...row,acceptance:row.acceptance?{...row.acceptance,packageIds:[...row.acceptance.packageIds]}:null,deliveries:row.deliveries.map(item=>({...item})),style:copyProposalStyle(row.style), sections: row.sections.map(item=>({...item})), packages: row.packages.map(item=>({...item})), sender: {...row.sender}, recipient: {...row.recipient}, branding: {...row.branding, defaults: {...row.branding.defaults}} }; }
// 기능 : 고객/프로젝트 생성 초안의 첫 오류를 필드와 표시 키로 구분한다.
export function proposalDraftField(input: ProposalDraft) {
  if (!input.clientId) return { field: "clientId", key: "proposal.chooseClient" } as const;
  if (input.clientId === "new" && (!input.clientName.trim() || input.clientName.trim().length > 200)) return { field: "clientName", key: "proposal.invalidClientName" } as const;
  if (input.clientId === "new" && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.clientEmail.trim()) || input.clientEmail.length > 254)) return { field: "clientEmail", key: "proposal.invalidEmail" } as const;
  if (!input.projectId) return { field: "projectId", key: "proposal.chooseProject" } as const;
  if (input.projectId === "new" && (!input.projectName.trim() || input.projectName.trim().length > 200)) return { field: "projectName", key: "proposal.invalidProjectName" } as const;
  if (input.clientId === "new" && input.projectId !== "new") return { field: "projectId", key: "proposal.newClientProject" } as const;
  return null;
}

const proposalDraftErrors = {
  "proposal.chooseClient": "Choose a client.",
  "proposal.invalidClientName": "Enter a client name of 1–200 characters.",
  "proposal.invalidEmail": "Enter a valid client email.",
  "proposal.chooseProject": "Choose a project.",
  "proposal.invalidProjectName": "Enter a project name of 1–200 characters.",
  "proposal.newClientProject": "A new client needs a new project.",
} as const;

// 기능 : 생성 저장소는 언어와 독립된 기존 검증 결과를 사용한다.
export function proposalDraftIssue(input: ProposalDraft) {
  const issue = proposalDraftField(input);
  return issue ? proposalDraftErrors[issue.key] : "";
}

// 기능 : 제안서 항목의 표시 원문과 고정된 소수 정밀도를 검증한다.
export function proposalItemIssue(input: ProposalItemDraft) {
  if (!input.title.trim() || input.title.length > 200) return { field: "title", key: "proposal.itemNameError" } as const;
  if (input.description.length > 10000) return { field: "description", key: "service.descriptionIssue" } as const;
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(input.price.trim())) return { field: "price", key: "service.priceIssue" } as const;
  return null;
}
// 기능 : 같은 고객 ID 재선택은 초안을 유지하고 다른 고객 선택만 종속 값을 초기화한다.
export function selectProposalClient(draft: ProposalDraft, clientId: string): ProposalDraft { return clientId === draft.clientId ? draft : { ...draft, clientId, clientName: "", clientEmail: "", projectId: "new", projectName: "" }; }
// 기능 : 같은 프로젝트 ID 재선택은 신규 프로젝트 입력을 지우지 않는다.
export function selectProposalProject(draft: ProposalDraft, projectId: string): ProposalDraft { return projectId === draft.projectId ? draft : { ...draft, projectId, projectName: "" }; }
// 기능 : 관찰된 문서 패키지의 최소 통화 단위를 표시용 합계로만 변환한다.
export function proposalAmount(row: Pick<Proposal, "packages" | "currency">, locale: Locale = "en") {
  return formatMoney(locale, row.packages.reduce((sum, item) => sum + item.amountMinor, 0) / 100, row.currency);
}

// 기능 : 제안서·프로젝트 내부 복귀 경로만 수용하고 외부·잘못된 값은 현재 목록으로 대체한다.
export function proposalReturnPath(value:unknown,fallback="/app/proposals"){return typeof value==="string"&&(/^\/app\/proposals(?:[?#]|$)/.test(value)||/^\/app\/projects(?:\/|[?#]|$)/.test(value))?value:fallback;}
