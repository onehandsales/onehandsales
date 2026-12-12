import { personalEn } from "@/lib/i18n/personal-messages";
import type { Message } from "@/lib/i18n/translate";

type PersonalErrorKey = Extract<keyof typeof personalEn, `personal.err${string}`>;
const errorEntries = Object.entries(personalEn) as [keyof typeof personalEn, string][];
const personalErrors = new Map(errorEntries.flatMap(([key, message]) =>
  key.startsWith("personal.err") ? [[message, key as PersonalErrorKey]] : [],
));

// 기능 : 목 저장소의 오류 의미와 복구 안내를 현재 표시 언어로 제공한다.
export function personalErrorCopy(error: string, fallback: Message, t: (message: Message) => string) {
  const key = personalErrors.get(error);
  return t(key ? { key } : fallback);
}
