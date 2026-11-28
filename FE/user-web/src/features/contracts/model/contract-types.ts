import type { ClientData } from "@/features/clients";
import type { ProjectView } from "@/features/projects";
import type { PreviewScope, Scenario } from "@/features/preview";

export type ContractTemplate = { id: string; name: string; available: boolean };
export type ContractAttachment = { id: string; name: string; file: Blob };
export type ContractBasics = {
  templateId: string; clientId: string; projectId: string;
  country: string; region: string; throughCompany: boolean; companyName: string;
  businessType: string; representative: string; title: string;
  clientKind: string; clientName: string; scopeText: string; attachment: ContractAttachment | null;
};
export type ContractData = { clients: ClientData; projects: ProjectView[]; templates: ContractTemplate[]; companyName: string; authorName: string };
export type ContractState = { version: number; scenario: Scenario };
export interface ContractStore {
  connect(): () => void; subscribe(listener: () => void): () => void;
  getSnapshot(): ContractState; setScenario(value: Scenario): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<ContractData>;
}
