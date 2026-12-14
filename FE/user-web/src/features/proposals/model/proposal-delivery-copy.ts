import { formatDateOnly } from "@/lib/i18n/formatters";
import type { Locale } from "@/lib/i18n/locale";

export type ProposalNotice =
  | "proposalDelivery.dateSaved"
  | "proposalDelivery.sentNotice"
  | "proposalDelivery.acceptedSaved"
  | "proposalDelivery.archivedSaved"
  | "proposalDelivery.settingsSaved"
  | "proposalDelivery.ruleSaved";

// 기능 : 저장된 날짜의 UTC 일자를 바꾸지 않고 현재 언어로 표시한다.
export function proposalDisplayDate(date: string, locale: Locale) {
  return formatDateOnly(locale, date, { month: "short", day: "numeric", year: "numeric" });
}

// 기능 : 만료의 검증 결과에 해당하는 안내를 표시 경계에서 선택한다.
export function proposalExpiryIssue(message: string) {
  if (message.includes("1900")) return "proposalDelivery.dateRange";
  if (message.includes("YYYY-MM-DD")) return "proposalDelivery.dateHint";
  if (message.includes("passed")) return "proposalDelivery.past";
  if (message.includes("supported expiration")) return "proposalDelivery.expiryInvalid";
  return "proposalDelivery.writeError";
}
