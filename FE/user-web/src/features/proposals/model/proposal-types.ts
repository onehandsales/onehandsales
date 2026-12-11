import type { ProposalDelivery, ProposalEmailDraft } from "./proposal-delivery";
import type { ProposalStyle } from "./proposal-style";
import type { PreviewScope, Scenario } from "@/features/preview";
import type { ClientData } from "@/features/clients";
import type { ProjectView } from "@/features/projects";
import type { Service } from "@/features/services";
import type { DocumentBrandSnapshot } from "@/features/company-setup";

export type ProposalSection = { id: string; title: string; text: string };
export type ProposalPackage = { id: string; title: string; amountMinor: number; description?: string; unit?: Service["unit"]; serviceId?: string };
export type ProposalItemDraft = { title: string; description: string; price: string };
export type ProposalTemplate = { id: string; name: string; title: string; industry: string; available: boolean; cover: boolean; sections: ProposalSection[]; packages: ProposalPackage[] };
export type Proposal = { id: string; workspaceId: string; templateId: string; clientId: string; projectId: string; revision: number; style: ProposalStyle; title: string; sections: ProposalSection[]; packages: ProposalPackage[]; currency: "USD"; sender: { name: string; email: string }; recipient: { contactId: string; name: string; email: string }; branding: DocumentBrandSnapshot; cover: boolean; status: "Drafted"|"Sent"|"Accepted"; acceptance: {mode:"internal"; actorId:string; packageIds:string[]; acceptedAt:number}|null; archivedAt:number|null; expirationDate:string|null; deliveries:ProposalDelivery[]; createdAt: number };
export type ProposalDraft = { templateId: string; clientId: string; clientName: string; clientEmail: string; projectId: string; projectName: string };
export type ProposalData = { proposals: Proposal[]; clients: ClientData; projects: ProjectView[] };
export type ProposalState = { version: number; contextRevision: number; scenario: Scenario };
export interface ProposalStore {
  connect(): () => void; subscribe(listener: () => void): () => void; getSnapshot(): ProposalState; setScenario(value: Scenario): void; now(): number;
  read(scope: PreviewScope, signal: AbortSignal): Promise<ProposalData>;
  current(scope: PreviewScope, id: string): Proposal | null;
  setExpiration(scope:PreviewScope,id:string,revision:number,date:string|null,submission:string,signal:AbortSignal):Promise<Proposal>;
  accept(scope:PreviewScope,id:string,revision:number,packageIds:string[],submission:string,signal:AbortSignal):Promise<Proposal>;
  archive(scope:PreviewScope,id:string,revision:number,submission:string,signal:AbortSignal):Promise<Proposal>;
  send(scope:PreviewScope,id:string,revision:number,input:ProposalEmailDraft,submission:string,signal:AbortSignal):Promise<Proposal>;
  addService(scope: PreviewScope, id: string, revision: number, serviceId: string, serviceRevision: number, submission: string, signal: AbortSignal): Promise<Proposal>;
  saveItem(scope: PreviewScope, id: string, revision: number, itemId: string, input: ProposalItemDraft, submission: string, signal: AbortSignal): Promise<Proposal>;
  saveStyle(scope: PreviewScope,id:string,revision:number,style:ProposalStyle,submission:string,signal:AbortSignal):Promise<Proposal>;
  create(scope: PreviewScope, input: ProposalDraft, submission: string, signal: AbortSignal): Promise<Proposal>;
}
