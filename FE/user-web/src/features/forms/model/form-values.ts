import type { FormContent, FormQuestion, FormResponse, FormSettings, PublishedForm, WorkspaceForm } from "./form-types";

// 기능 : 질문·선택지·로컬 파일 메타데이터를 독립 복사하고 불변 Blob만 공유한다.
export function copyQuestion(value: FormQuestion): FormQuestion { return { ...value, options: value.options.map(option => ({ ...option })), attachment: value.attachment ? { ...value.attachment } : null }; }
// 기능 : 제목과 질문 구성의 읽기 결과가 저장 원본을 수정하지 않게 한다.
export function copyContent(value: FormContent): FormContent { return { ...value, questions: value.questions.map(copyQuestion) }; }
// 기능 : 저장된 폼을 독립 snapshot으로 조회한다.
export function copyForm(value: WorkspaceForm): WorkspaceForm { return { ...value, content: copyContent(value.content), settings: copySettings(value.settings), published: value.published ? copyPublished(value.published) : null }; }
// 기능 : 스타일 메타데이터는 초안·저장본·게시본마다 분리하고 불변 Blob만 공유한다.
export function copySettings(value: FormSettings): FormSettings { return { ...value, background: value.background ? { ...value.background } : null, logo: value.logo ? { ...value.logo } : null }; }
// 기능 : 게시 구성은 이후 편집이 소급 적용되지 않는 독립 snapshot이다.
export function copyPublished(value: PublishedForm): PublishedForm { return { ...value, content: copyContent(value.content), settings: copySettings(value.settings) }; }
// 기능 : 응답의 제출 당시 구성과 답변을 현재 폼 편집에서 분리한다.
export function copyResponse(value: FormResponse): FormResponse { return { ...value, snapshot: copyPublished(value.snapshot), answers: Object.fromEntries(Object.entries(value.answers).map(([id, answer]) => [id, Array.isArray(answer) ? [...answer] : answer && typeof answer === "object" ? { ...answer } : answer])) }; }
