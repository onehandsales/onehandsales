import type { FormContent, FormQuestion, WorkspaceForm } from "./form-types";

// 기능 : 질문·선택지·로컬 파일 메타데이터를 독립 복사하고 불변 Blob만 공유한다.
export function copyQuestion(value: FormQuestion): FormQuestion { return { ...value, options: value.options.map(option => ({ ...option })), attachment: value.attachment ? { ...value.attachment } : null }; }
// 기능 : 제목과 질문 구성의 읽기 결과가 저장 원본을 수정하지 않게 한다.
export function copyContent(value: FormContent): FormContent { return { ...value, questions: value.questions.map(copyQuestion) }; }
// 기능 : 저장된 폼을 독립 snapshot으로 조회한다.
export function copyForm(value: WorkspaceForm): WorkspaceForm { return { ...value, content: copyContent(value.content) }; }
