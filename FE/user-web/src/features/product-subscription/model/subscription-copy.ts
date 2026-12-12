import { subscriptionEn } from "@/lib/i18n/subscription-messages";
import { intlLocales, type Locale } from "@/lib/i18n/locale";
import type { Message } from "@/lib/i18n/translate";

type MessageKey = Extract<keyof typeof subscriptionEn, `subscription.err${string}`>;
const errors = new Map<string, MessageKey>(Object.entries(subscriptionEn).flatMap(([key, value]) =>
  key.startsWith("subscription.err") ? [[value, key as MessageKey] as const] : [],
));
const features = {
  "All Templates": "feature0", "Client CRM": "feature1", "Invoicing & Payments": "feature2",
  "Proposals & Contracts": "feature3", "Scheduling & Forms": "feature4", "Remove Bonsai Branding": "feature5",
  "Workflow Automations": "feature6", "Branded Client Portal": "feature7", "QuickBooks Integration": "feature8",
  "Time Tracking Insights": "feature9", "Subcontractor Management": "feature10", "Subcontractor Onboarding": "feature11",
  "Subcontractor Payments": "feature12", "Unlimited Subcontractors": "feature13", "Unlimited Clients & Projects": "feature14",
  "Forms & Questionnaires": "feature15", "Tasks & Time Tracking": "feature16", "Expense Tracking": "feature17",
  "Everything in Starter plus...": "feature18", "White-Labeled Client Experience": "feature19",
  "Calendly Integration": "feature20", "Zapier Integration": "feature21", "Everything in the other plans...": "feature22",
} as const;

// 기능 : 저장 오류의 의미를 유지하며 현재 언어의 복구 안내를 제공한다.
export function subscriptionError(error: string, t: (message: Message) => string) {
  return t({ key: errors.get(error) ?? "subscription.errOperation" });
}

// 기능 : 기존 기능 목록을 현재 언어로 표시한다.
export function subscriptionFeature(feature: string, t: (message: Message) => string) {
  const key = features[feature as keyof typeof features];
  return key ? t({ key: `subscription.${key}` }) : feature;
}

// 기능 : 저장된 UTC 기준일을 유지하고 날짜 표기만 지역화한다.
export function subscriptionDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(intlLocales[locale], { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}
