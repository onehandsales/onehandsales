import { formatMoney } from "@/lib/i18n/formatters";
import { translate } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/locale";
import type { ServiceDraft, ServiceValues } from "./service-types";

// 기능 : 기존 목 입력 계약의 첫 오류와 해당 필드를 함께 반환한다.
export function serviceIssue(input: ServiceDraft): { field: keyof ServiceDraft; message: string } | null {
  const name = input.name.trim();
  if (!name || name.length > 200) return { field: "name", message: "Enter a service name of 1–200 characters." };
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(input.price.trim())) return { field: "price", message: "Enter a non-negative price with up to two decimal places." };
  if (!["USD", "EUR", "GBP"].includes(input.currency)) return { field: "currency", message: "Choose a supported currency." };
  if (!["fixed", "hour", "day", "item"].includes(input.unit)) return { field: "unit", message: "Choose a service unit." };
  if (input.description.length > 10000) return { field: "description", message: "Keep the description within 10,000 characters." };
  return null;
}
// 기능 : 공백·금액 정밀도·필수값을 검증하고 정수 minor의 저장값을 만든다.
export function serviceValues(input: ServiceDraft): ServiceValues {
  const issue = serviceIssue(input); if (issue) throw new Error(issue.message);
  return { name: input.name.trim(), description: input.description, currency: input.currency, unit: input.unit, categoryId: input.categoryId, priceMinor: Math.round(Number(input.price) * 100) };
}
// 기능 : 저장된 단가를 소수 두 자리 입력 초안으로 복사한다.
export function serviceDraft(values?: ServiceValues): ServiceDraft {
  return values ? { name: values.name, description: values.description, currency: values.currency, unit: values.unit, categoryId: values.categoryId, price: (values.priceMinor / 100).toFixed(2) } : { name: "", description: "", currency: "USD", unit: "fixed", categoryId: null, price: "" };
}
// 기능 : 통화와 단위를 합치되 원시 최소 통화 단위의 저장값은 변경하지 않는다.
export function servicePrice(values: Pick<ServiceValues, "currency" | "priceMinor" | "unit">, locale: Locale = "en") {
  const price = formatMoney(locale, values.priceMinor / 100, values.currency);
  if (values.unit === "fixed") return price;
  const unit = { hour: "service.hourRate", day: "service.dayRate", item: "service.itemRate" } as const;
  return price + " / " + translate(locale, { key: unit[values.unit] });
}
