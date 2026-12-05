import type { ClientData } from "@/features/clients";
import type { ProjectView } from "@/features/projects";
import type { PreviewScope, Scenario } from "@/features/preview";
import type { DocumentBrandSnapshot } from "@/features/document-branding/model/branding-types";

export type ContractTemplate = { id: string; name: string; available: boolean };
export type ContractAttachment = { id: string; name: string; file: Blob };
export type ContractBasics = {
  templateId: string; clientId: string; projectId: string;
  country: string; region: string; throughCompany: boolean; companyName: string;
  businessType: string; representative: string; title: string;
  clientKind: string; clientName: string; scopeText: string; attachment: ContractAttachment | null;
};
export type ContractPaymentDraft = { method: string; currency: string; rate: string; deposit: string; invoiceWhen: string; days: string; lateFee: string; start: string; end: string; autoSend: boolean };
export type ContractPayment = { method: "hourly"; currency: "USD"; rateMinor: number; depositMinor: number; invoiceWhen: "end"; days: number; lateFee: number; start: string; end: string; autoSend: boolean; plannedAmountMinor: number };
export type ContractTourState = { step: 0 | 1 | 2; closed: boolean; finished: boolean };
export type ContractSignature = { id:string; contractId:string; actorId:string; name:string; signedAt:number; mode:"local-mock" };
export type Contract = { id: string; workspaceId: string; revision: number; title: string; basics: ContractBasics; payment: ContractPayment; branding: DocumentBrandSnapshot; authorId: string; authorName: string; authorEmail: string; signature: ContractSignature | null; createdAt: number; status: "Drafted" | "Finalized"; type: "Standardized" | "Fully Editable"; sentAt: null; customerSignature: null; body: string };
export type ContractData = { contracts: Contract[]; clients: ClientData; projects: ProjectView[]; templates: ContractTemplate[]; companyName: string; authorName: string };
export type ContractState = { version: number; contextRevision: number; scenario: Scenario };
export interface ContractStore {
  connect(): () => void; subscribe(listener: () => void): () => void;
  getSnapshot(): ContractState; setScenario(value: Scenario): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<ContractData>;
  current(scope: PreviewScope, id: string): Contract | null;
  create(scope: PreviewScope, basics: ContractBasics, payment: ContractPaymentDraft, intent: string, signal: AbortSignal): Promise<Contract>;
  convert(scope: PreviewScope, id: string, revision: number, intent: string, signal: AbortSignal): Promise<Contract>;
  tour(scope: PreviewScope, id: string): ContractTourState;
  moveTour(scope: PreviewScope, id: string, action: "next" | "back" | "close" | "finish"): void;
  sign(scope: PreviewScope, id: string, revision: number, name: string, intent: string, signal: AbortSignal): Promise<Contract>;
  now(): number;
}
