import type { PreviewScope, Scenario } from "@/features/preview";

export type ServiceUnit = "fixed" | "hour" | "day" | "item";
export type ServiceCurrency = "USD" | "EUR" | "GBP";
export type ServiceValues = { name: string; description: string; priceMinor: number; currency: ServiceCurrency; unit: ServiceUnit; categoryId: string | null };
export type Service = ServiceValues & { id: string; workspaceId: string; revision: number; templateId: string | null };
export type ServiceCategory = { id: string; name: string; color: string; sourceCategoryId: string };
export type ServiceTemplate = Omit<ServiceValues, "categoryId"> & { id: string; industry: string; category: Omit<ServiceCategory, "id"> };
export type ServiceLibrary = { services: Service[]; categories: ServiceCategory[] };
export type ServiceState = { version: number; contextRevision: number; scenario: Scenario };
export type ServiceDraft = Omit<ServiceValues, "priceMinor"> & { price: string };
export interface ServiceStore {
  connect(): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): ServiceState;
  setScenario(value: Scenario): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<ServiceLibrary>;
  templates(scope: PreviewScope): ServiceTemplate[];
  current(scope: PreviewScope, id: string): Service | null;
  save(scope: PreviewScope, id: string | null, revision: number, input: ServiceDraft, submission: string, signal: AbortSignal): Promise<Service>;
  copy(scope: PreviewScope, templateId: string, submission: string, signal: AbortSignal): Promise<Service>;
  remove(scope: PreviewScope, id: string, revision: number, submission: string, signal: AbortSignal): Promise<void>;
}
