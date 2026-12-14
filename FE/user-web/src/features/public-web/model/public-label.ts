import type { Locale } from "@/lib/i18n/locale";
import labels from "../data/public-labels.json";

const translated: Readonly<Record<string, readonly string[]>> = labels;

// 기능 : 원본 경로 식별자는 유지하면서 공개 메뉴에 현재 언어의 이름을 표시한다.
export function publicLabel(label: string, locale: Locale) {
  if (locale === "en" || !Object.hasOwn(translated, label)) return label;
  return translated[label]?.[locale === "ko" ? 0 : 1] ?? label;
}
