import { translate } from "@/lib/i18n/translate";
import { formatDateOnly, formatMoney } from "@/lib/i18n/formatters";
import type { Locale } from "@/lib/i18n/locale";
import type { SearchItem } from "./search-types";

const statusMessages = {
  "To Do": "status.todo", "In Progress": "status.progress", Done: "status.done",
  Drafted: "status.draft", Scheduled: "status.scheduled", Sent: "status.sent",
  Paid: "status.paid", Finalized: "status.finalized", Accepted: "status.accepted",
  "New Lead": "status.newLead", Completed: "status.completed", Active: "status.active",
  Invoice: "search.kind.Invoice",
} as const;
const statusKeys: Readonly<Record<string, typeof statusMessages[keyof typeof statusMessages]>> = statusMessages;
// 기능 : 검색 캐시의 원시 날짜/금액/상태만 현지화하며 객체 제목과 사용자 지정 상태는 보존한다.
export function searchItemText(item: SearchItem, locale: Locale) {
  const data = item.display;
  const statusKey = data?.status ? statusKeys[data.status] : undefined;
  // 이유 : 상태 리소스는 모두 변수가 없는 키이며 사용자 원문은 별도로 유지한다.
  const status = data?.customStatus ? data.status ?? "" : statusKey ? translate(locale, { key: statusKey }) : data?.status ?? "";
  const invoice = data?.invoice;
  const title = invoice ? translate(locale, { key: "search.invoiceTitle", values: { name: invoice.clientName } }) : item.title || translate(locale, { key: "search.untitled" });
  const detail = invoice ? [formatMoney(locale, invoice.amount, invoice.currency), formatDateOnly(locale, invoice.issued), status].join(" · ")
    : data?.date ? translate(locale, data.date.kind === "started" ? { key: "search.started", values: { date: formatDateOnly(locale, data.date.value) } } : { key: "search.due", values: { status, date: formatDateOnly(locale, data.date.value) } })
    : data ? status : item.detail;
  return { title, detail };
}
