import type { PreviewScope } from "@/features/preview";
export type PaymentScenario = "normal" | "slow" | "read-error" | "connect-error" | "callback-error" | "toggle-error" | "expired" | "denied";
export type MockStripeAccount = "stripe-demo-a" | "stripe-demo-b";
export type PaymentConnection = { id: string; workspaceId: string; provider: "stripe"; accountId: MockStripeAccount; email: string; cardPayments: boolean; revision: number; connectedAt: number };
export type PaymentAttempt = { id: string; workspaceId: string; actorId: string; accountId: MockStripeAccount; stage: "bonsai" | "stripe" | "returning" | "complete"; expiresAt: number; resendAt: number };
export type PaymentState = { contextRevision: number; version: number; scenario: PaymentScenario };
export interface InvoicePaymentStore {
  connect(): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): PaymentState;
  setScenario(scenario: PaymentScenario): void;
  now(): number;
  read(scope: PreviewScope, signal: AbortSignal): Promise<PaymentConnection | null>;
  begin(scope: PreviewScope, id: string, accountId: MockStripeAccount, signal: AbortSignal): Promise<PaymentAttempt>;
  verify(scope: PreviewScope, id: string, stage: "bonsai" | "stripe", code: string, signal: AbortSignal): Promise<PaymentAttempt>;
  resend(scope: PreviewScope, id: string, signal: AbortSignal): Promise<PaymentAttempt>;
  complete(scope: PreviewScope, id: string, signal: AbortSignal): Promise<PaymentConnection>;
  cancel(scope: PreviewScope, id: string): void;
  toggle(scope: PreviewScope, id: string, revision: number, enabled: boolean, intent: string, signal: AbortSignal): Promise<PaymentConnection>;
}
