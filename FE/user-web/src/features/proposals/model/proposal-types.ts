import type { ProposalStyle } from "./proposal-style";
import type { PreviewScope, Scenario } from "@/features/preview";
import type { ClientData } from "@/features/clients";
import type { ProjectView } from "@/features/projects";
import type { DocumentBrandSnapshot } from "@/features/company-setup";

export type ProposalSection = { id: string; title: string; text: string };
export type ProposalPackage = { id: string; title: string; amountMinor: number };
export type ProposalTemplate = { id: string; name: string; title: string; industry: string; available: boolean; cover: boolean; sections: ProposalSection[]; packages: ProposalPackage[] };
export type Proposal = { id: string; workspaceId: string; templateId: string; clientId: string; projectId: string; revision: number; style: ProposalStyle; title: string; sections: ProposalSection[]; packages: ProposalPackage[]; currency: "USD"; sender: { name: string; email: string }; recipient: { contactId: string; name: string; email: string }; branding: DocumentBrandSnapshot; cover: boolean; status: "Drafted"; createdAt: number };
export type ProposalDraft = { templateId: string; clientId: string; clientName: string; clientEmail: string; projectId: string; projectName: string };
export type ProposalData = { proposals: Proposal[]; clients: ClientData; projects: ProjectView[] };
export type ProposalState = { version: number; scenario: Scenario };
export interface ProposalStore {
  connect(): () => void; subscribe(listener: () => void): () => void; getSnapshot(): ProposalState; setScenario(value: Scenario): void; now(): number;
  read(scope: PreviewScope, signal: AbortSignal): Promise<ProposalData>;
  current(scope: PreviewScope, id: string): Proposal | null;
  saveStyle(scope: PreviewScope,id:string,revision:number,style:ProposalStyle,submission:string,signal:AbortSignal):Promise<Proposal>;
  create(scope: PreviewScope, input: ProposalDraft, submission: string, signal: AbortSignal): Promise<Proposal>;
}
