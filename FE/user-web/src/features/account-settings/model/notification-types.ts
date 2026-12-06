import type { PreviewScope } from "@/features/preview";
import type { AccountScenario } from "./profile-types";
export const notificationLabels = {
  app: "App notifications and reminders (contract/invoice/proposal viewed, upcoming invoices, weekly reminder, etc).",
  articles: "Helpful articles and tips about freelancing.",
  features: "New feature announcements and other Bonsai updates.",
  subscription: "Bonsai subscription reminders & any payment failures.",
  tasks: "Reminders for overdue and soon to be due tasks.",
} as const;
export type NotificationKey = keyof typeof notificationLabels;
export type NotificationDraft = Record<NotificationKey, boolean> & { timerMinutes: string };
export type NotificationSettings = Record<NotificationKey, boolean> & { timerMinutes: number; id: string; userId: PreviewScope["actorId"]; revision: number };
export type NotificationIntent = { requestId: string; settingsId: string; revision: number; draft: NotificationDraft };
export type DesktopPermission = "default" | "granted" | "denied" | "unsupported";
export type NotificationStore = {
  connect(): () => void; subscribe(listener: () => void): () => void;
  getSnapshot(): { version: number; contextRevision: number; scenario: AccountScenario; desktop: DesktopPermission };
  setScenario(scenario: AccountScenario): void;
  setDesktop(scope: PreviewScope, value: DesktopPermission): void;
  display(scope: PreviewScope): NotificationSettings | null;
  read(scope: PreviewScope, signal: AbortSignal): Promise<NotificationSettings>;
  save(scope: PreviewScope, input: NotificationIntent, signal: AbortSignal): Promise<NotificationSettings>;
};
// 기능 : 타이머 초안의 빈 값·실제 0·소수·비숫자를 명시한 목 지원 범위와 구분한다.
export function notificationError(draft: NotificationDraft) {
  if (Object.keys(notificationLabels).some(key => typeof draft[key as NotificationKey] !== "boolean")) return "Invalid notification preference.";
  return /^\d+$/.test(draft.timerMinutes) && Number(draft.timerMinutes) >= 1 && Number(draft.timerMinutes) <= 10080 ? "" : "Use a whole number from 1 to 10080 minutes in this local preview.";
}
// 기능 : 저장된 정수 타이머를 입력 문자열로 복사하고 설정 ID와 분리한다.
export function notificationDraft(saved: NotificationSettings): NotificationDraft { return { app: saved.app, articles: saved.articles, features: saved.features, subscription: saved.subscription, tasks: saved.tasks, timerMinutes: String(saved.timerMinutes) }; }
