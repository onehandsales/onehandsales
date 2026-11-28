import type { ClientData } from "@/features/clients";
import type { ProjectView } from "@/features/projects";
import type { PreviewScope, Scenario } from "@/features/preview";

export type QuestionType = "short" | "long" | "number" | "single" | "multiple" | "date" | "content" | "download" | "upload" | "dropdown" | "rating" | "website" | "phone";
export type FormOption = { id: string; label: string };
export type FormAttachment = { id: string; name: string; file: Blob };
export type FormQuestion = { id: string; title: string; description: string; type: QuestionType; required: boolean; options: FormOption[]; attachment: FormAttachment | null };
export type FormContent = { title: string; description: string; questions: FormQuestion[] };
export type FormTemplate = { id: string; title: string; types: string[]; industries: string[]; content: FormContent | null; previewRequired: string[] };
export type FormAlignment = "left" | "center" | "right";
export type FormSettings = { background: FormAttachment | null; coverPreset: boolean; logo: FormAttachment | null; displayLogo: boolean; logoAlignment: FormAlignment; titleAlignment: FormAlignment; submitAlignment: FormAlignment; font: "Arial"; textColor: string; formColor: string; pageColor: string; submitColor: string; submitTextColor: string; captcha: boolean };
export type PublishedForm = { version: number; sourceRevision: number; sourceSettingsRevision: number; publishedAt: number; content: FormContent; settings: FormSettings };
export type WorkspaceForm = { id: string; workspaceId: string; templateId: string | null; revision: number; settingsRevision: number; createdAt: number; content: FormContent; settings: FormSettings; published: PublishedForm | null };
export type FormAnswer = string | string[] | FormAttachment | null;
export type FormResponse = { id: string; formId: string; workspaceId: string; createdAt: number; displayName: string; firstName: string; lastName: string; email: string; clientId: string | null; source: "recorded-sample" | "submitted"; snapshot: PublishedForm; answers: Record<string, FormAnswer> };
export type FormShareDraft = { clientId: string; projectId: string; contactId: string; message: string };
export type FormShare = FormShareDraft & { id: string; formId: string; workspaceId: string; publishedVersion: number; email: string; createdAt: number; status: "mock-sent" };
export type FormShareChoices = { clients: ClientData; projects: ProjectView[] };
export type PublicForm = { id: string; workspaceId: string; published: PublishedForm };
export type FormsState = { version: number; scenario: Scenario };
export type FormsData = { forms: WorkspaceForm[]; templates: FormTemplate[]; responses: FormResponse[]; shares: FormShare[] };
export interface FormStore {
  connect(): () => void; subscribe(listener: () => void): () => void;
  getSnapshot(): FormsState; setScenario(scenario: Scenario): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<FormsData>;
  current(scope: PreviewScope, id: string): WorkspaceForm | null;
  create(scope: PreviewScope, templateId: string | null, intent: string, signal: AbortSignal): Promise<WorkspaceForm>;
  saveContent(scope: PreviewScope, id: string, content: FormContent, revision: number, intent: string, signal: AbortSignal): Promise<WorkspaceForm>;
  saveSettings(scope: PreviewScope, id: string, settings: FormSettings, revision: number, intent: string, signal: AbortSignal): Promise<WorkspaceForm>;
  publishForm(scope: PreviewScope, id: string, revision: number, settingsRevision: number, intent: string, signal: AbortSignal): Promise<WorkspaceForm>;
  loadSamples(scope: PreviewScope, signal: AbortSignal): Promise<void>;
  shareChoices(scope: PreviewScope, signal: AbortSignal): Promise<FormShareChoices>;
  sendForm(scope: PreviewScope, id: string, draft: FormShareDraft, intent: string, signal: AbortSignal): Promise<FormShare>;
  readPublic(workspaceId: string, id: string, signal: AbortSignal): Promise<PublicForm>;
  now(): number;
}
