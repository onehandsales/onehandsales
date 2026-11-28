import type { FormShareDraft } from "./form-types";
// 기능 : 공유 초안은 placeholder를 실제 메시지나 수신자로 저장하지 않는다.
export function emptyFormShare(): FormShareDraft { return { clientId: "", projectId: "", contactId: "", message: "" }; }
// 기능 : 같은 ID 재선택은 입력을 보존하고 다른 고객·프로젝트 변경은 종속 초안을 폐기한다.
export function selectShareTarget(draft: FormShareDraft, field: "clientId" | "projectId", id: string): FormShareDraft { if (draft[field] === id) return draft; return field === "clientId" ? { ...emptyFormShare(), clientId: id } : { ...draft, projectId: id, message: "" }; }
// 기능 : 원본 토큰을 복원하지 않고 현재 앱 메모리의 게시 폼을 가리키는 로컬 경로를 만든다.
export function publicFormPath(workspaceId: string, id: string) { return `/f/${encodeURIComponent(workspaceId)}/${encodeURIComponent(id)}`; }
// 기능 : 링크와 임베드는 같은 폼 ID를 유지하고 헤더 표시만 query로 지정한다.
export function formEmbedCode(url: string, hideHeader: boolean) { return `<iframe src="${url}?embed=true&amp;hideHeader=${hideHeader}" frameborder="0" width="100%" height="100%" style="min-height:600px"></iframe>`; }
