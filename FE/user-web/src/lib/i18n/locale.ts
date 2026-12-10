export const locales = ["ko", "ja", "en"] as const;
export type Locale = typeof locales[number];
export const localeNames: Record<Locale, string> = { ko: "한국어", ja: "日本語", en: "English" };
export const localeStorageKey = "onehand.locale";
export const intlLocales: Record<Locale, string> = { ko: "ko-KR", ja: "ja-JP", en: "en-US" };
export type LocaleStorage = Pick<Storage, "getItem" | "setItem">;

// 기능 : 저장된 값 중 지원하는 언어만 허용하고 브라우저 언어와 무관하게 한국어를 기본값으로 삼는다.
export function isLocale(value: unknown): value is Locale { return locales.some(locale => locale === value); }
// 기능 : 저장소 접근이 차단된 브라우저에서도 앱 진입을 허용한다.
export function browserLocaleStorage(): LocaleStorage | undefined {
  try { return window.localStorage; } catch { return undefined; }
}
// 기능 : 누락·손상·읽기 거부를 한국어 기본값으로 복구한다.
export function readLocale(storage = browserLocaleStorage()): Locale {
  try { const value = storage?.getItem(localeStorageKey); return isLocale(value) ? value : "ko"; } catch { return "ko"; }
}
// 기능 : 언어 선호만 저장하고 쓰기 거부가 현재 화면 전환을 막지 않게 한다.
export function persistLocale(locale: Locale, storage = browserLocaleStorage()): void {
  try { storage?.setItem(localeStorageKey, locale); } catch { /* 저장 불가 환경에서는 현재 문서의 선택만 유지한다. */ }
}
