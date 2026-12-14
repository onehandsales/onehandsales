import { translate, type Message } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/locale";
const sources: Record<string, Message> = {
  Projects: { key: "nav.projects" }, Tasks: { key: "nav.tasks" }, Invoices: { key: "nav.invoices" },
  Contracts: { key: "nav.contracts" }, Proposals: { key: "nav.proposals" }, Forms: { key: "nav.forms" }, Time: { key: "nav.time" },
};
const statuses: Record<string, Message> = {
  Drafted: { key: "status.draft" }, Draft: { key: "status.draft" }, Sent: { key: "status.sent" }, Signed: { key: "dash.action.signed" },
  Accepted: { key: "status.accepted" }, Paid: { key: "status.paid" }, Scheduled: { key: "status.scheduled" }, Finalized: { key: "status.finalized" },
  "To Do": { key: "status.todo" }, "In Progress": { key: "status.progress" }, Done: { key: "status.done" },
};
// 기능 : 원본 조회 영역 코드는 유지하며 영역 이름만 현재 언어로 표시한다.
export function dashboardSource(locale: Locale, source: string) { return sources[source] ? translate(locale, sources[source]) : source; }
// 기능 : 기본 상태만 번역하고 사용자가 정한 상태 이름은 원문으로 유지한다.
export function dashboardStatus(locale: Locale, status: string, custom = false) { return !custom && statuses[status] ? translate(locale, statuses[status]) : status; }
