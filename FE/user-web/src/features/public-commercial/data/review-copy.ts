import type { Locale } from "@/lib/i18n/locale";
import summaries from "./review-summaries.json";

// 기능 : 후기 식별자로만 현지어 역할과 요약을 선택한다.
export function readReviewSummary(id: string, locale: Locale) {
  if (locale === "en") return undefined;
  return summaries[id as keyof typeof summaries]?.[locale === "ko" ? 0 : 1];
}
