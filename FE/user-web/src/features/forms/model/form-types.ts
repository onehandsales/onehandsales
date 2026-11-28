import type { PreviewScope, Scenario } from "@/features/preview";

export type QuestionType = "short" | "long" | "number" | "single" | "multiple" | "date" | "content" | "download" | "upload" | "dropdown" | "rating" | "website" | "phone";
export type FormOption = { id: string; label: string };
export type FormAttachment = { id: string; name: string; file: Blob };
export type FormQuestion = { id: string; title: string; description: string; type: QuestionType; required: boolean; options: FormOption[]; attachment: FormAttachment | null };
export type FormContent = { title: string; description: string; questions: FormQuestion[] };
export type FormTemplate = { id: string; title: string; types: string[]; industries: string[]; content: FormContent | null; previewRequired: string[] };
export type WorkspaceForm = { id: string; workspaceId: string; templateId: string | null; revision: number; createdAt: number; content: FormContent };
export type FormsState = { version: number; scenario: Scenario };
export type FormsData = { forms: WorkspaceForm[]; templates: FormTemplate[] };
export interface FormStore {
  connect(): () => void; subscribe(listener: () => void): () => void;
  getSnapshot(): FormsState; setScenario(scenario: Scenario): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<FormsData>;
  current(scope: PreviewScope, id: string): WorkspaceForm | null;
  create(scope: PreviewScope, templateId: string | null, intent: string, signal: AbortSignal): Promise<WorkspaceForm>;
  saveContent(scope: PreviewScope, id: string, content: FormContent, revision: number, intent: string, signal: AbortSignal): Promise<WorkspaceForm>;
  now(): number;
}
