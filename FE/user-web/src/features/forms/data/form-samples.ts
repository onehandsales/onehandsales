import type { FormResponse, WorkspaceForm } from "../model/form-types";
import { copyContent, copyPublished, copySettings } from "../model/form-values";
import { defaultFormSettings } from "../model/form-settings";
import { graphicContent } from "./form-templates";

// 기능 : 원본 0건·2건 상태를 구분된 폼·응답 ID로 구성하며 실제 제출이나 고객 매칭으로 해석하지 않는다.
export function recordedFormSample(workspaceId: string, count: 0 | 2): { form: WorkspaceForm; responses: FormResponse[] } {
  const id = `${workspaceId}:form-sample-${count}`; const content = graphicContent();
  content.questions = content.questions.map((question, index) => { const questionId = `${id}:question-${index + 1}`; return { ...question, id: questionId, options: question.options.map((option, optionIndex) => ({ ...option, id: `${questionId}:option-${optionIndex + 1}` })) }; });
  const settings = defaultFormSettings(); const published = { version: 1, sourceRevision: 0, sourceSettingsRevision: 0, publishedAt: Date.UTC(2024, 1, 1), content: copyContent(content), settings: copySettings(settings) };
  const form: WorkspaceForm = { id, workspaceId, templateId: "form-template:graphic", revision: 0, settingsRevision: 0, createdAt: Date.UTC(2024, 1, 1), content, settings, published };
  const responses: FormResponse[] = count ? [{ name: "Jane Studio", email: "janesmith1.mobbin@gmail.com", minute: 15 }, { name: "jsmith.mobbin@gmail.com", email: "jsmith.mobbin@gmail.com", minute: 14 }].map((value, index) => ({ id: `${id}:response-sample-${index + 1}`, formId: id, workspaceId, createdAt: Date.UTC(2024, 1, 8, 10, value.minute), displayName: value.name, firstName: "", lastName: "", email: value.email, clientId: null, source: "recorded-sample", snapshot: copyPublished(published), answers: {} })) : [];
  return { form, responses };
}
