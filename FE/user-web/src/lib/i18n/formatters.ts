import { intlLocales, type Locale } from "./locale";
type DateOptions = Omit<Intl.DateTimeFormatOptions, "timeZone">;
// 기능 : 표시 숫자만 지역 형식으로 바꾸고 입력 파싱·업무 계산은 수행하지 않는다.
export function formatNumber(locale: Locale, value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(intlLocales[locale], options).format(value);
}
// 기능 : 기존 주요 통화 단위 금액과 통화 코드를 유지한 채 표시만 현지화한다.
export function formatMoney(locale: Locale, amount: number, currency: string): string {
  return formatNumber(locale, amount, { style: "currency", currency });
}
// 기능 : 날짜 전용 값을 UTC로 고정해 표시 언어나 장치 시간대로 날짜가 바뀌지 않게 한다.
export function formatDateOnly(locale: Locale, value: string, options: DateOptions = { year: "numeric", month: "short", day: "numeric" }): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new RangeError("Expected an ISO date-only value");
  const date = new Date(value + "T00:00:00.000Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new RangeError("Invalid date-only value");
  return new Intl.DateTimeFormat(intlLocales[locale], { ...options, timeZone: "UTC" }).format(date);
}
// 기능 : 업무에서 정한 시간대와 실제 시각을 그대로 사용해 표시만 현지화한다.
export function formatInstant(locale: Locale, value: Date | number, timeZone: string, options: DateOptions = { dateStyle: "medium", timeStyle: "short" }): string {
  return new Intl.DateTimeFormat(intlLocales[locale], { ...options, timeZone }).format(value);
}
