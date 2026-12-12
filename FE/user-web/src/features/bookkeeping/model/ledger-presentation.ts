import { formatDateOnly, formatMoney } from "@/lib/i18n/formatters";
import { intlLocales, type Locale } from "@/lib/i18n/locale";
import { ledgerEn } from "@/lib/i18n/ledger-messages";
import { translate, type Message } from "@/lib/i18n/translate";

type LedgerPlainKey = Extract<Message, { key: string; values?: never }>["key"];
const errorKeys = [
  "ledger.readErr", "ledger.writeErr", "ledger.saveErr", "ledger.denied", "ledger.writeDenied", "ledger.saveUnavailable",
  "ledger.validPeriod", "ledger.validFilterAmount", "ledger.validAmountOrder", "ledger.validFilterCurrency", "ledger.validNameIncome",
  "ledger.validPositive", "ledger.validNonzero", "ledger.validDay", "ledger.validCurrency", "ledger.validFilter",
  "ledger.validCategory", "ledger.validProject", "ledger.validPage",
  "ledger.incomeAmountFormat", "ledger.incomeAmountZero", "ledger.incomeDayFormat", "ledger.incomeCurrencyTax",
  "ledger.incomeDeletePending", "ledger.incomeSaveMissing",
  "ledger.editBilled", "ledger.expenseConflict", "ledger.expenseNameError", "ledger.expenseIntervalError", "ledger.expenseUnitError",
  "ledger.expenseNoteError", "ledger.categoryNameError", "ledger.categoryColorError", "ledger.bulkFailed", "ledger.bulkClosed",
  "ledger.imageReadFailed", "ledger.imageNameError", "ledger.badExpenseImage", "ledger.imageTypeError", "ledger.imageSizeError",
  "ledger.categoryWorkspace", "ledger.projectWorkspace", "ledger.businessCategory", "ledger.reloadExpense", "ledger.reloadCategories",
  "ledger.reloadBulk", "ledger.availableCategory",
] as const satisfies readonly (keyof typeof ledgerEn & LedgerPlainKey)[];
const errorKeyByText: ReadonlyMap<string, LedgerPlainKey> = new Map(errorKeys.map(key => [ledgerEn[key], key]));

// 기능 : 목 저장소가 반환한 오류를 현재 언어에서 설명하고 기존 데이터 계약을 보존한다.
export function ledgerError(locale: Locale, error: string) {
  const key = errorKeyByText.get(error);
  return key ? translate(locale, { key }) : locale === "en" ? error : translate(locale, { key: "ledger.unknownError" });
}

// 기능 : 합계는 최소 통화 단위, 날짜는 UTC 달력일을 유지하면서 표시만 바꾼다.
export function displayLedgerMoney(locale: Locale, minor: number, currency: string) {
  return formatMoney(locale, minor / 100, currency);
}

export function displayLedgerDate(locale: Locale, day: string) {
  return formatDateOnly(locale, day);
}

// 기능 : 일요일부터 시작하는 기존 달력 열의 현지화된 짧은 이름을 반환한다.
export function ledgerWeekdays(locale: Locale) {
  if (locale === "en") return ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const formatter = new Intl.DateTimeFormat(intlLocales[locale], { weekday: "narrow", timeZone: "UTC" });
  return Array.from({ length: 7 }, (_, index) => formatter.format(Date.UTC(2024, 0, 7 + index)));
}

export function ledgerMonthLabel(locale: Locale, date: Date) {
  return new Intl.DateTimeFormat(intlLocales[locale], { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}
