import type { PreviewScope } from "@/features/preview";
export type AccountScenario = "normal" | "slow" | "read-error" | "save-error" | "denied" | "missing";
export type ProfileDraft = { firstName: string; lastName: string; email: string; title: string; photo: File | null };
export type Profile = ProfileDraft & { id: string; userId: PreviewScope["actorId"]; revision: number; photoId: string | null };
export type ProfileIntent = { requestId: string; profileId: string; revision: number; draft: ProfileDraft };
export type ProfileStore = {
  connect(): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): { version: number; contextRevision: number; scenario: AccountScenario };
  setScenario(scenario: AccountScenario): void;
  display(scope: PreviewScope): Profile | null;
  read(scope: PreviewScope, signal: AbortSignal): Promise<Profile>;
  save(scope: PreviewScope, intent: ProfileIntent, signal: AbortSignal): Promise<Profile>;
};
