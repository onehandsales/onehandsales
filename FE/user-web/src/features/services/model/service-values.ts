import type { ServiceDraft, ServiceValues } from "./service-types";

// 기능 : 명시한 로컬 가격 정책에 따라 공백·음수·과도한 정밀도와 필수 이름을 검증한다.
export function serviceValues(input: ServiceDraft): ServiceValues {
  const name = input.name.trim();
  if (!name || name.length > 200) throw new Error("Enter a service name of 1–200 characters.");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(input.price.trim())) throw new Error("Enter a non-negative price with up to two decimal places.");
  if (!["USD", "EUR", "GBP"].includes(input.currency)) throw new Error("Choose a supported currency.");
  if (!["fixed", "hour", "day", "item"].includes(input.unit)) throw new Error("Choose a service unit.");
  if (input.description.length > 10000) throw new Error("Keep the description within 10,000 characters.");
  return { name, description: input.description, currency: input.currency, unit: input.unit, categoryId: input.categoryId, priceMinor: Math.round(Number(input.price) * 100) };
}
// 기능 : 저장된 단가를 소수 두 자리 입력 초안으로 복사한다.
export function serviceDraft(values?: ServiceValues): ServiceDraft {
  return values ? { name: values.name, description: values.description, currency: values.currency, unit: values.unit, categoryId: values.categoryId, price: (values.priceMinor / 100).toFixed(2) } : { name: "", description: "", currency: "USD", unit: "fixed", categoryId: null, price: "" };
}
// 기능 : 통화와 단위를 합치되 원시 최소 통화 단위의 저장값은 변경하지 않는다.
export function servicePrice(values: Pick<ServiceValues, "currency" | "priceMinor" | "unit">) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: values.currency }).format(values.priceMinor / 100) + (values.unit === "fixed" ? "" : ` / ${values.unit}`);
}
