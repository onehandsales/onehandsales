import { companyEn } from "@/lib/i18n/company-messages";
import type { Message } from "@/lib/i18n/translate";

const errorEntries = Object.entries(companyEn) as [keyof typeof companyEn, string][];
const companyErrors = new Map(errorEntries.flatMap(([key, message]) =>
  key.startsWith("company.err") ? [[message, key as Extract<keyof typeof companyEn, `company.err${string}`>]] : [],
));

type CountryMessage = "company.malaysia" | "company.singapore" | "company.korea" | "company.us";
const countryKeys = new Map<string, CountryMessage>([
  ["Malaysia", "company.malaysia"], ["Singapore", "company.singapore"],
  ["South Korea", "company.korea"], ["United States", "company.us"],
] as const);

// 기능 : 기존 목 오류 계약을 유지하면서 현재 화면의 언어로 오류를 표시한다.
export function companyErrorCopy(error: string, fallback: Message, t: (message: Message) => string) {
  const key = companyErrors.get(error);
  return t(key ? { key } : fallback);
}

// 기능 : 저장된 국가 값과 화면에 표시하는 국가 이름을 분리한다.
export function companyCountryCopy(country: string, t: (message: Message) => string) {
  const key = countryKeys.get(country);
  return key ? t({ key }) : country;
}
