import type { PreviewScope, Scenario } from "@/features/preview";

export type InvoiceDefaults = { clientPaysFees: boolean; lateFee: string; taxRate: string; dueDays: string; taxId: string; note: string };
export type InvoicePresentation = { layout: "Studio" | "Foundation" | "Classic"; paymentLayout: "Side-By-Side" | "Single-Column"; timesheet: boolean; lockAttachments: boolean; partialPayments: boolean; tipping: boolean; projectName: boolean; hideUnits: boolean; preciseRate: boolean; otherPayment: boolean };
export type SavedSetting<T> = { id: string; workspaceId: string; revision: number; values: T };
export type InvoiceRecord = { id: string; workspaceId: string; clientId: string; projectId: string; number: string; issued: string; due: string; currency: "USD"; totalMinor: number; paidMinor: number; recurring: boolean; clientName: string; projectName: string };
export type InvoiceData = { invoices: InvoiceRecord[]; defaults: SavedSetting<InvoiceDefaults>; presentation: SavedSetting<InvoicePresentation> };
export type InvoiceState = { version: number; scenario: Scenario; sample: "initial" | "later" };
export type InvoiceDocumentDefaults = { sourceId: string; sourceRevision: number; workspaceId: string; lateFee: number | null; taxRate: number | null; dueDays: number; clientPaysFees: boolean; taxId: string; note: string };
export interface InvoiceStore {
  connect(): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): InvoiceState;
  setScenario(value: Scenario): void;
  setSample(value: InvoiceState["sample"]): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<InvoiceData>;
  saveDefaults(scope: PreviewScope, input: SavedSetting<InvoiceDefaults>, intent: string, signal: AbortSignal): Promise<SavedSetting<InvoiceDefaults>>;
  savePresentation(scope: PreviewScope, input: SavedSetting<InvoicePresentation>, intent: string, signal: AbortSignal): Promise<SavedSetting<InvoicePresentation>>;
  documentDefaults(scope: PreviewScope): InvoiceDocumentDefaults;
}
