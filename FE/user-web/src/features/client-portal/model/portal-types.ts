import type { PreviewScope } from "@/features/preview";
export type PortalScenario = "normal" | "slow" | "read-error" | "save-error" | "denied" | "missing";
export type PortalSettings = { id: string; workspaceId: string; revision: number; enabled: boolean; bonsaiBranding: boolean; header: { id: string; file: File } | null };
export type PortalPatch = { enabled: boolean } | { bonsaiBranding: boolean } | { header: File | null };
export type PortalIntent = { requestId: string; settingsId: string; revision: number; patch: PortalPatch };
export type PortalData = { settings: PortalSettings; brand: { companyId: string; revision: number; logo: File | null; color: string; font: string | null } };
export type PortalStore = {
  subscribe(listener: () => void): () => void;
  getSnapshot(): { version: number; contextRevision: number; brandVersion: number; scenario: PortalScenario };
  connect(): () => void;
  setScenario(value: PortalScenario): void;
  read(scope: PreviewScope, signal: AbortSignal): Promise<PortalData>;
  save(scope: PreviewScope, intent: PortalIntent, signal: AbortSignal): Promise<PortalSettings>;
};
