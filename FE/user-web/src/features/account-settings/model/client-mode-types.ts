import type { PreviewScope } from "@/features/preview";

export type ClientModeScenario = "normal" | "slow" | "read-error" | "missing" | "denied";
export type ClientModeRecord = Readonly<{ id: string; accountId: string; mode: "contractor" }>;
export type ClientModeStore = {
  connect(): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): { version: number; scenario: ClientModeScenario };
  setScenario(scenario: ClientModeScenario): void;
  read(scope: PreviewScope, accountId: string, signal: AbortSignal): Promise<ClientModeRecord>;
};
