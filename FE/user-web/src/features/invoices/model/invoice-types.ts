import type { InvoiceReceipt, InvoiceReceiptInput } from "./invoice-receipt";
import type { InvoiceDelivery, InvoiceDeliveryInput } from "./invoice-delivery";
import type { ClientData } from "@/features/clients";
import type { ProjectView } from "@/features/projects";
import type { DocumentBrandSnapshot } from "@/features/company-setup";
import type { PreviewScope, Scenario } from "@/features/preview";

export type InvoiceDefaults = { clientPaysFees: boolean; lateFee: string; taxRate: string; dueDays: string; taxId: string; note: string };
export type InvoicePresentation = { layout: "Studio" | "Foundation" | "Classic"; paymentLayout: "Side-By-Side" | "Single-Column"; timesheet: boolean; lockAttachments: boolean; partialPayments: boolean; tipping: boolean; projectName: boolean; hideUnits: boolean; preciseRate: boolean; otherPayment: boolean };
export type SavedSetting<T> = { id: string; workspaceId: string; revision: number; values: T };
export type InvoiceRecord = { status?: "Drafted" | "Scheduled" | "Sent" | "Paid"; id: string; workspaceId: string; clientId: string; projectId: string; number: string; issued: string; due: string; currency: "USD"; totalMinor: number; paidMinor: number; recurring: boolean; clientName: string; projectName: string };
export type InvoiceData = { projectIds: string[]; documents: InvoiceDocument[]; invoices: InvoiceRecord[]; defaults: SavedSetting<InvoiceDefaults>; presentation: SavedSetting<InvoicePresentation> };
export type InvoiceState = { contextRevision: number; version: number; scenario: Scenario; sample: "initial" | "later" };
export type InvoiceDocumentDefaults = { sourceId: string; sourceRevision: number; workspaceId: string; lateFee: number | null; taxRate: number | null; dueDays: number; clientPaysFees: boolean; taxId: string; note: string };
export interface InvoiceStore {
  recordPayment(scope: PreviewScope, id: string, revision: number, input: InvoiceReceiptInput, intent: string, signal: AbortSignal): Promise<InvoiceDocument>;
  now(): number;
  deliver(scope: PreviewScope, id: string, revision: number, input: InvoiceDeliveryInput, intent: string, signal: AbortSignal): Promise<InvoiceDocument>;
  cancelSchedule(scope: PreviewScope, id: string, deliveryId: string, intent: string, signal: AbortSignal): Promise<InvoiceDocument>;
  connect(): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): InvoiceState;
  setScenario(value: Scenario): void;
  setSample(value: InvoiceState["sample"]): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<InvoiceData>;
  saveDefaults(scope: PreviewScope, input: SavedSetting<InvoiceDefaults>, intent: string, signal: AbortSignal): Promise<SavedSetting<InvoiceDefaults>>;
  savePresentation(scope: PreviewScope, input: SavedSetting<InvoicePresentation>, intent: string, signal: AbortSignal): Promise<SavedSetting<InvoicePresentation>>;
  choices(scope: PreviewScope, signal: AbortSignal): Promise<InvoiceChoices>;
  create(scope: PreviewScope, input: InvoiceCreateDraft, intent: string, signal: AbortSignal): Promise<InvoiceDocument>;
  updateDocument(scope: PreviewScope, id: string, revision: number, input: InvoiceDetails, intent: string, signal: AbortSignal): Promise<InvoiceDocument>;
  timeOptions(scope: PreviewScope, documentId: string, signal: AbortSignal): Promise<InvoiceTime[]>;
  prepareTime(scope: PreviewScope, documentId: string, selection: InvoiceTimeSelection, intent: string, signal: AbortSignal): Promise<InvoiceItem[]>;
  services(scope: PreviewScope, signal: AbortSignal): Promise<import("@/features/services").Service[]>;
  copyService(scope: PreviewScope, documentId: string, itemId: string, serviceId: string): InvoiceItem;
  initialDraft(scope: PreviewScope): InvoiceCreateDraft;
  documentDefaults(scope: PreviewScope): InvoiceDocumentDefaults;
}

export type InvoiceChoices = { clients: ClientData; projects: ProjectView[] };
export type InvoiceKind = "single" | "recurring" | "subscription";
export type InvoiceDetails = { issued: string; due: string; note: string; taxId: string; content?: InvoiceContent };
export type InvoiceCreateDraft = { kind: InvoiceKind; clientId: string; projectId: string; interval: string; unit: "weeks" | "months"; end: "manual" | "date"; until: string; issued: string; due: string };
export type InvoiceDocument = InvoiceRecord & { revision: number; status: "Drafted" | "Scheduled" | "Sent" | "Paid"; deliveries: InvoiceDelivery[]; receipts: InvoiceReceipt[]; kind: InvoiceKind; repeat: { interval: number; unit: "weeks" | "months"; until: string | null } | null; defaults: InvoiceDocumentDefaults; note: string; taxId: string; createdAt: number; senderName: string; senderEmail: string; senderAddress: string; companyName: string; recipientName: string; recipientEmail: string; branding: DocumentBrandSnapshot | null; content: InvoiceContent };

export type InvoiceFile = { id: string; name: string; file: File };
export type InvoiceItem = { id: string; name: string; description: string; quantity: string; price: string; unit: "fixed" | "hour" | "day" | "item"; service: { id: string; revision: number; workspaceId: string; currency: string } | null; time?: InvoiceTime[] };
export type InvoiceContent = { items: InvoiceItem[]; tax: string; discount: string; header: InvoiceFile | null; logo: InvoiceFile | null; hideLogo: boolean; attachments: InvoiceFile[] };

export type InvoiceTime = { id: string; workspaceId: string; clientId: string; projectId: string; taskId: string; taskName: string; memberId: string; day: string; seconds: number; rateMinor: number; amountMinor: number; note: string };
export type InvoiceTimeSelection = { from: string; to: string; ids: string[]; previous: InvoiceItem[] };
