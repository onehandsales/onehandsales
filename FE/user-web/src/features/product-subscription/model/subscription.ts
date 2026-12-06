import type { CancellationCommands, CancellationRead } from "./cancellation";
import type { PreviewScope } from "@/features/preview";

export type PlanId = "starter" | "professional" | "business";
export type BillingCycle = "yearly" | "monthly";
export type PaymentFixture = "" | "virtual-valid" | "virtual-invalid" | "virtual-expired";
export type SubscriptionScenario = "normal" | "slow" | "read-error" | "verification-error" | "save-error" | "after-save-read-error" | "cancel-error" | "cancel-read-error" | "feedback-error" | "feedback-read-error" | "denied";
export const subscriptionScenarios: SubscriptionScenario[] = ["normal", "slow", "read-error", "verification-error", "save-error", "after-save-read-error", "cancel-error", "cancel-read-error", "feedback-error", "feedback-read-error", "denied"];
export const subscriptionClock = "2024-02-08T12:00:00.000Z";
export const planChoices: { id: PlanId; name: string; audience: string; monthly: number; features: string[] }[] = [
  { id: "starter", name: "Starter", audience: "For new freelancers", monthly: 25, features: ["All Templates", "Client CRM", "Invoicing & Payments", "Proposals & Contracts", "Scheduling & Forms"] },
  { id: "professional", name: "Professional", audience: "For established solopreneurs", monthly: 39, features: ["Remove Bonsai Branding", "Workflow Automations", "Branded Client Portal", "QuickBooks Integration", "Time Tracking Insights"] },
  { id: "business", name: "Business", audience: "For teams and agencies", monthly: 79, features: ["Subcontractor Management", "Subcontractor Onboarding", "Subcontractor Payments", "Unlimited Subcontractors"] },
];
// 원본 가입 선택 카드와 구독 설정의 상세 혜택 목록은 서로 다른 표시 자료다.
export const subscriptionPlanFeatures: Record<PlanId, string[]> = {
  starter: ["All Templates", "Unlimited Clients & Projects", "Invoicing & Payments", "Proposals & Contracts", "Forms & Questionnaires", "Tasks & Time Tracking", "Client CRM", "Expense Tracking"],
  professional: ["Everything in Starter plus...", "Remove Bonsai Branding", "White-Labeled Client Experience", "Workflow Automations", "Branded Client Portal", "QuickBooks Integration", "Calendly Integration", "Zapier Integration"],
  business: ["Everything in the other plans...", "Subcontractor Management", "Subcontractor Onboarding", "Subcontractor Payments", "Unlimited Subcontractors"],
};
export type SubscriptionQuote = { planId: "starter"; cycle: BillingCycle; currency: "USD"; totalMinor: number; monthlyMinor: number; priceVersion: string };
export type SubscriptionIntent = SubscriptionQuote & { id: string; scope: PreviewScope };
export type ProductSubscription = SubscriptionQuote & { id: string; workspaceId: string; actorId: string; requestId: string; status: "mock-active"; createdAt: string; periodStart: string; periodEnd: string };
export type SubscriptionReceipt = { id: string; subscriptionId: string; requestId: string; workspaceId: string; createdAt: string; periodStart: string; periodEnd: string; totalMinor: number; currency: "USD"; status: "mock-recorded" };
export type SubscriptionRead = CancellationRead & { subscription: ProductSubscription | null; receipts: SubscriptionReceipt[] };
export type SubscriptionStore = CancellationCommands & {
  connect: () => () => void; subscribe: (listener: () => void) => () => void;
  getSnapshot: () => { version: number; contextRevision: number; scenario: SubscriptionScenario };
  setScenario: (scenario: SubscriptionScenario) => void;
  read: (scope: PreviewScope, signal: AbortSignal) => Promise<SubscriptionRead>;
  begin: (scope: PreviewScope, cycle: BillingCycle, fixture: PaymentFixture) => SubscriptionIntent;
  verify: (scope: PreviewScope, requestId: string, signal: AbortSignal) => Promise<void>;
  commit: (scope: PreviewScope, requestId: string, signal: AbortSignal) => Promise<ProductSubscription>;
  cancel: (scope: PreviewScope, requestId: string) => void;
};
// 기능 : 원본의 Starter 월 환산액과 실제 주기 합계를 별도 정수 minor로 산출한다.
export function subscriptionQuote(cycle: BillingCycle): SubscriptionQuote {
  if (cycle !== "monthly" && cycle !== "yearly") throw new Error("Choose Monthly or Yearly.");
  return { planId: "starter", cycle, currency: "USD", totalMinor: cycle === "yearly" ? 25200 : 2500, monthlyMinor: cycle === "yearly" ? 2100 : 2500, priceVersion: "g79-starter-catalog2146" };
}
// 기능 : 가상 표본만 검증하며 실제 카드·보안코드를 입력/저장 계약에 포함하지 않는다.
export function paymentFixtureError(value: PaymentFixture) {
  if (!value) return "Select a virtual card. Do not enter real payment details.";
  if (value === "virtual-expired") return "This virtual card is expired. Select the valid virtual card.";
  if (value !== "virtual-valid") return "This virtual card is invalid. Select the valid virtual card.";
  return null;
}
// 기능 : 주입 시계의 UTC 날짜에서 월말·윤일을 clamp한 다음 주기 경계를 계산한다.
export function subscriptionPeriod(instant: string, cycle: BillingCycle) {
  const date = new Date(instant); if (!Number.isFinite(date.getTime())) throw new Error("Invalid subscription clock.");
  const year = date.getUTCFullYear(), month = date.getUTCMonth(), day = date.getUTCDate();
  const target = new Date(Date.UTC(year, month + (cycle === "yearly" ? 12 : 1), 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, last));
  return { periodStart: date.toISOString().slice(0, 10), periodEnd: target.toISOString().slice(0, 10) };
}
// 기능 : 정수 minor를 USD 표시 문자열로만 변환한다.
export function subscriptionMoney(minor: number) { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(minor / 100); }
