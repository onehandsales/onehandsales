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
export type PortalErrorCode = "denied" | "missing" | "read" | "save" | "changed" | "intent" | "invalid" | "verify";
// 기능 : 포털 실패 종류를 표시 문구와 분리해 보존한다.
export class PortalError extends Error {
  // 기능 : 기존 Error 진단 문장과 구조화된 실패 코드를 함께 전달한다.
  constructor(public readonly code: PortalErrorCode, message: string) { super(message); this.name = "PortalError"; }
}
