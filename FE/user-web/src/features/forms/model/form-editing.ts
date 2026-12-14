import type { FormContent, FormQuestion, QuestionType } from "./form-types";

export const questionTypes: { type: QuestionType; label: string; icon: string }[] = [
  { type: "short", label: "Short Text Question", icon: "▯" }, { type: "long", label: "Long Text Question", icon: "▤" },
  { type: "number", label: "Number Question", icon: "#" }, { type: "single", label: "Single Choice Question", icon: "◉" },
  { type: "multiple", label: "Multiple Choice Question", icon: "☑" }, { type: "date", label: "Date Select Question", icon: "▦" },
  { type: "content", label: "Custom Content", icon: "T" }, { type: "download", label: "Files Download", icon: "♧" },
  { type: "upload", label: "Files Upload", icon: "⇧" }, { type: "dropdown", label: "Dropdown Question", icon: "▾" },
  { type: "rating", label: "Star Rating", icon: "☆" }, { type: "website", label: "Website", icon: "▯" },
  { type: "phone", label: "Phone Number", icon: "#" },
];
// 기능 : 선택형 질문 여부를 저장 검증과 편집기에 같은 기준으로 제공한다.
export function isChoice(type: QuestionType) { return ["single", "multiple", "dropdown"].includes(type); }
// 기능 : 추가 질문은 제목이나 표시 순서와 독립적인 폼 소속 ID를 가진다.
export function newQuestion(formId: string, type: QuestionType): FormQuestion {
  const id = `${formId}:question-new-${crypto.randomUUID()}`;
  return { id, type, title: "", description: "", required: false, attachment: null, options: isChoice(type) ? [{ id: `${id}:option-${crypto.randomUUID()}`, label: "" }] : [] };
}
// 기능 : 위치 이동은 객체 ID를 다시 만들지 않고 첫·마지막 경계를 제한한다.
export function moveQuestion(content: FormContent, id: string, direction: -1 | 1): FormContent {
  const index = content.questions.findIndex(question => question.id === id); const target = index + direction;
  if (index < 0 || target < 0 || target >= content.questions.length) return content;
  const questions = [...content.questions]; [questions[index], questions[target]] = [questions[target]!, questions[index]!];
  return { ...content, questions };
}
// 기능 : 폼 파일도 기존 로컬 첨부와 같은 형식·2MB 한도에서만 메모리에 보관한다.
export function formFileError(file: Blob): string {
  if (!["application/pdf", "text/plain", "image/png", "image/jpeg", "image/webp"].includes(file.type)) return "Choose a PDF, text, PNG, JPEG or WebP file.";
  return file.size > 0 && file.size <= 2 * 1024 * 1024 ? "" : "Choose a file up to 2 MB.";
}
type ContentProblem = { message: string; field?: string };

// 기능 : 저장을 막는 첫 문제와 대응하는 편집 제어를 같은 검증 결과로 제공한다.
export function formContentProblem(formId: string, content: FormContent): ContentProblem | null {
  if (!content.title.trim() || content.title.length > 200) return { message: "Enter a form title of 1–200 characters.", field: "form-title" };
  if (content.description.length > 4000 || content.questions.length > 100) {
    return { message: "Use up to 4,000 description characters and 100 elements at this time.", field: content.description.length > 4000 ? "form-description" : undefined };
  }
  const ids = new Set<string>();
  for (const question of content.questions) {
    if (!question.id.startsWith(`${formId}:question-`) || ids.has(question.id)) return { message: "Question IDs must be unique and belong to this form." };
    ids.add(question.id);
    if (!questionTypes.some(value => value.type === question.type)) return { message: "Choose a supported question type." };
    const invalidTitle = !question.title.trim() || question.title.length > 1000;
    if (invalidTitle || question.description.length > 4000) {
      return { message: "Enter each question title (up to 1,000 characters) and keep descriptions within 4,000 characters.", field: `${question.id}:${invalidTitle ? "title" : "description"}` };
    }
    if (["content", "download"].includes(question.type) && question.required) return { message: "Display-only elements cannot require an answer." };
    if (isChoice(question.type) && (!question.options.length || question.options.length > 50)) {
      return { message: "Add 1–50 options to each choice question.", field: question.options[50] ? `${question.options[50].id}:label` : `${question.id}:add-option` };
    }
    if (!isChoice(question.type) && question.options.length) return { message: "Options belong to choice questions only." };
    if (question.attachment && question.type !== "download") return { message: "Attachments belong to Files Download elements only." };
    for (const option of question.options) {
      if (!option.id.startsWith(`${question.id}:option-`) || ids.has(option.id)) return { message: "Option IDs must be unique and belong to their question." };
      ids.add(option.id);
      if (!option.label.trim() || option.label.length > 500) return { message: "Enter option labels of 1–500 characters.", field: `${option.id}:label` };
    }
    if (question.attachment) {
      const error = formFileError(question.attachment.file);
      if (error) return { message: error, field: `${question.id}:file` };
    }
    if (question.type === "download" && !question.attachment) return { message: "Choose a file for each Files Download element.", field: `${question.id}:file` };
  }
  return null;
}

// 기능 : 기존 저장소와 검증 호출에는 동일한 오류 문구를 전달한다.
export function contentIssue(formId: string, content: FormContent): string {
  return formContentProblem(formId, content)?.message ?? "";
}
