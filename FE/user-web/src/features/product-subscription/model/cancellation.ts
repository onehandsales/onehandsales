import type { PreviewScope } from "@/features/preview";
import type { ProductSubscription } from "./subscription";

export const cancellationReasons = [
  { id: "missing-features", label: "Bonsai is missing features" },
  { id: "no-work", label: "I don't have work right now" },
  { id: "hard-to-use", label: "I couldn't use it effectively" },
  { id: "forgot-trial", label: "I forgot to cancel my trial" },
  { id: "too-expensive", label: "Bonsai is too expensive" },
  { id: "inactive-business", label: "My business is no longer active" },
] as const;
export type CancellationReason = typeof cancellationReasons[number]["id"];
export type CancellationIntent = { id: string; scope: PreviewScope; subscription: ProductSubscription; reason: CancellationReason };
export type ScheduledCancellation = { id: string; requestId: string; subscriptionId: string; workspaceId: string; actorId: string; reason: CancellationReason; requestedAt: string; endsAt: string; status: "mock-scheduled"; subscriptionSnapshot: ProductSubscription };
export type FeedbackIntent = { id: string; scope: PreviewScope; cancellationId: string; subscriptionId: string; answer: string };
export type CancellationFeedback = { id: string; requestId: string; cancellationId: string; subscriptionId: string; workspaceId: string; actorId: string; answer: string; createdAt: string };
export type CancellationRead = { cancellation: ScheduledCancellation | null; feedback: CancellationFeedback | null };
export type CancellationCommands = {
  beginCancellation: (scope: PreviewScope, subscriptionId: string, reason: CancellationReason) => CancellationIntent;
  commitCancellation: (scope: PreviewScope, requestId: string, signal: AbortSignal) => Promise<ScheduledCancellation>;
  beginFeedback: (scope: PreviewScope, cancellationId: string, answer: string) => FeedbackIntent;
  commitFeedback: (scope: PreviewScope, requestId: string, signal: AbortSignal) => Promise<CancellationFeedback>;
  abandonCancellationRequest: (scope: PreviewScope, requestId: string) => void;
};
// 기능 : 설문 제출에만 공백·길이 검증을 적용하고 예약 자체의 조건으로 사용하지 않는다.
export function feedbackError(answer: string) {
  if (!answer.trim()) return "Enter an answer before submitting feedback. Your cancellation remains scheduled.";
  if (answer.trim().length > 2000) return "Use 2,000 characters or fewer. Your cancellation remains scheduled.";
  return null;
}
// 기능 : 저장된 날짜 전용 종료 경계를 UTC에서 표시하며 요청일로 재계산하지 않는다.
export function cancellationDate(date: string) { return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)); }
