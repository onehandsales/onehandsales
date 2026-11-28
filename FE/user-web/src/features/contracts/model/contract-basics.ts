import type { ContractBasics, ContractData } from "./contract-types";
export const contractBusinessTypes = ["limited liability company", "corporation", "sole proprietorship", "partnership"];

// 기능 : 원본 선택 화면의 샘플 기본값과 프로젝트 진입 ID를 기존 데이터에서 찾는다.
export function initialContractBasics(data: ContractData, projectId: string): ContractBasics {
  const project = data.projects.find(row => row.id === projectId);
  const client = data.clients.clients.find(row => row.id === project?.clientId) ?? data.clients.clients.find(row => row.id.endsWith(":client-sample"));
  return { templateId: "", clientId: client?.id ?? "", projectId: project?.id ?? data.projects.find(row => row.clientId === client?.id)?.id ?? "", country: "US", region: "", throughCompany: true, companyName: data.companyName, businessType: "", representative: data.authorName, title: "", clientKind: "company", clientName: client?.displayName ?? "", scopeText: "", attachment: null };
}
// 기능 : 동일 고객 선택은 모든 초안을 보존하고 다른 고객은 종속 관계와 당사자 표시를 교체한다.
export function selectContractClient(draft: ContractBasics, id: string, data: ContractData): ContractBasics {
  if (draft.clientId === id) return draft;
  return { ...draft, clientId: id, projectId: "", clientKind: "company", clientName: data.clients.clients.find(row => row.id === id)?.displayName ?? "" };
}
// 기능 : 같은 국가 재선택은 주 입력을 유지하고 변경할 때만 종속 지역을 비운다.
export function selectContractCountry(draft: ContractBasics, country: string): ContractBasics {
  return draft.country === country ? draft : { ...draft, country, region: "" };
}
// 기능 : 계약 초안의 가변 메타데이터를 분리하고 불변 메모리 Blob만 공유한다.
export function copyContractBasics(draft: ContractBasics): ContractBasics {
  return { ...draft, attachment: draft.attachment ? { ...draft.attachment } : null };
}
// 기능 : SOW 첨부는 실제 업로드 없이 지원 형식과 2MB 로컬 한도를 검사한다.
export function contractFileError(file: Blob): string {
  if (!["application/pdf", "text/plain", "image/png", "image/jpeg", "image/webp"].includes(file.type)) return "Choose a PDF, text, PNG, JPEG or WebP file.";
  return file.size > 0 && file.size <= 2 * 1024 * 1024 ? "" : "Choose a file up to 2 MB.";
}
// 기능 : 단계별 초안을 같은 ID 관계와 명시한 목 지원 범위로 검증한다.
export function contractBasicsIssue(draft: ContractBasics, data: ContractData, step: number): string {
  if (!data.templates.some(row => row.id === draft.templateId && row.available)) return "Choose the Design template. Other template contents are not available in this preview.";
  if (!data.clients.clients.some(row => row.id === draft.clientId)) return "Select a client from this workspace.";
  if (!data.projects.some(row => row.id === draft.projectId && row.clientId === draft.clientId)) return "Select a project belonging to this client.";
  if (step < 1) return "";
  if (draft.country !== "US" || draft.region !== "CA") return "Select the supported United States / California sample.";
  if (draft.throughCompany && !contractBusinessTypes.includes(draft.businessType)) return "Select your company type.";
  const names = [draft.clientName, draft.throughCompany ? draft.companyName : draft.representative];
  if (names.some(name => !name.trim() || name.trim().length > 200)) return "Enter party names of 1–200 characters.";
  if (!["company", "individual"].includes(draft.clientKind)) return "Choose a client type.";
  if (draft.throughCompany && draft.businessType !== "sole proprietorship" && draft.title.length > 200) return "Keep your title within 200 characters.";
  if (step < 2) return "";
  if (!draft.scopeText.trim() || draft.scopeText.length > 4000) return "Describe the scope of work in 1–4,000 characters.";
  if (draft.attachment) return contractFileError(draft.attachment.file);
  return "";
}
