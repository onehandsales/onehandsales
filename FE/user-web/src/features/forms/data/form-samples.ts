import type { FormResponse, WorkspaceForm } from "../model/form-types";
import { copyContent, copyPublished, copySettings } from "../model/form-values";
import { defaultFormSettings } from "../model/form-settings";
import { graphicContent } from "./form-templates";

// 기능 : 원본 0건·2건 상태를 구분된 폼·응답 ID로 구성하며 실제 제출이나 고객 매칭으로 해석하지 않는다.
export function recordedFormSample(workspaceId: string, count: 0 | 2): { form: WorkspaceForm; responses: FormResponse[] } {
  const id = `${workspaceId}:form-sample-${count}`; const content = graphicContent();
  content.questions = content.questions.map((question, index) => { const questionId = `${id}:question-${index + 1}`; return { ...question, id: questionId, options: question.options.map((option, optionIndex) => ({ ...option, id: `${questionId}:option-${optionIndex + 1}` })) }; });
  // 이유 : 원본 공개/응답 상세에 확인된 날짜는 이 기록 표본에만 추가하며 템플릿 원본을 바꾸지 않는다.
  content.questions.push({ id: `${id}:question-date`, title: "When are you planning to kickstart the project?", description: "", type: "date", required: false, options: [], attachment: null });
  const settings = defaultFormSettings(); const published = { version: 1, sourceRevision: 0, sourceSettingsRevision: 0, publishedAt: Date.UTC(2024, 1, 1), content: copyContent(content), settings: copySettings(settings) };
  const form: WorkspaceForm = { id, workspaceId, templateId: "form-template:graphic", revision: 0, settingsRevision: 0, createdAt: Date.UTC(2024, 1, 1), content, settings, published };
  const responses: FormResponse[] = count ? [{ name: "Jane Studio", email: "janesmith1.mobbin@gmail.com", minute: 15 }, { name: "jsmith.mobbin@gmail.com", email: "jsmith.mobbin@gmail.com", minute: 14 }].map((value, index) => ({ id: `${id}:response-sample-${index + 1}`, formId: id, workspaceId, createdAt: Date.UTC(2024, 1, 8, 10, value.minute), displayName: value.name, firstName: "", lastName: "", email: value.email, clientId: null, projectId: null, shareId: null, source: "recorded-sample", snapshot: copyPublished(published), answers: {} })) : [];
  // 이유 : 첫 상세에서 실제 관찰된 답변만 해당 질문·선택지 ID로 기록하고 다른 응답은 미수록으로 남긴다.
  const detail = responses[0];
  if (detail) for (const question of content.questions) { detail.answers[question.id] = ["multiple", "single"].includes(question.type) ? question.options.filter(option => ["Logo", "E-newsletter", "Poster", "PDF", ".png", "Credit card", "A rework or reimagining of an existing brand ethos and palette?"].includes(option.label)).map(option => option.id) : question.type === "number" ? "200" : null; if (question.type === "single") detail.answers[question.id] = (detail.answers[question.id] as string[])[0] ?? null; }
  return { form, responses };
}
