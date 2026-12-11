import type { ProjectTimeEntry } from "@/features/projects/data-access";
import { projectDay } from "@/features/projects/data-access";
export type TimeRow = ProjectTimeEntry & { projectId: string; projectName: string; clientName: string; taskTitle: string; taskAvailable: boolean; memberName: string };
export type TimeReportData = { entries: TimeRow[]; historicalSummary: boolean };
export type TimeFilters = { search: string; project: string; task: string; member: string; billing: string; from: string; to: string };
// 기능 : 목록과 보고서의 URL 조건을 구분하고 원본 기간을 보고서 목 기본값으로 제공한다.
export function timeFilters(params: URLSearchParams): TimeFilters { const insights = params.get("tab") === "insights"; return { search: params.get("q") ?? "", project: params.get("timeProjectFilter") ?? "", task: params.get("timeTaskFilter") ?? "", member: params.get("timeMemberFilter") ?? "", billing: params.get("billing") ?? "", from: params.get("from") ?? (insights ? "2024-01-23" : ""), to: params.get("to") ?? (insights ? "2024-02-06" : "") }; }
// 기능 : 날짜 또는 청구 필터 오류를 현재 표시 언어와 독립된 키로 구분한다.
export function timeFilterIssue(filters: TimeFilters) {
  try { projectDay(filters.from); projectDay(filters.to); } catch { return "time.badDate"; }
  if (filters.from && filters.to && filters.from > filters.to) return "time.dateOrder";
  if (!["", "unbilled", "billed", "nonbillable"].includes(filters.billing)) return "time.billingError";
  return "";
}
const filterErrors = {
  "time.badDate": "Enter a valid date.",
  "time.dateOrder": "Start date must be on or before end date.",
  "time.billingError": "Choose a valid billing filter.",
} as const;
// 기능 : 모델에서 검증 실패 사유를 유지하고 화면은 별도 메시지 키를 사용한다.
export function timeFilterError(filters: TimeFilters) {
  const issue = timeFilterIssue(filters);
  return issue ? filterErrors[issue] : "";
}
// 기능 : 날짜 양끝을 포함하고 ID와 표시 검색을 분리하여 기록을 선택한다.
export function filterTime(rows: TimeRow[], filters: TimeFilters) { const error = timeFilterError(filters); if (error) throw new Error(error); const text = filters.search.trim().toLowerCase(); return rows.filter(row => (!filters.project || row.projectId === filters.project) && (!filters.task || row.taskId === filters.task) && (!filters.member || row.memberId === filters.member) && (!filters.from || row.day >= filters.from) && (!filters.to || row.day <= filters.to) && (!filters.billing || timeBilling(row) === filters.billing) && (!text || [row.taskTitle, row.note, row.projectName, row.clientName, row.memberName].join(" ").toLowerCase().includes(text))); }
// 기능 : 청구 가능 여부와 청구 진행 상태를 구분하며 입금 상태를 만들지 않는다.
export function timeBilling(row: ProjectTimeEntry) { return row.billable === false ? "nonbillable" : row.billingStatus ?? "unbilled"; }
// 기능 : 원시 초와 저장 minor 금액을 각각 합산하고 요율 없는 행을 따로 센다.
export function timeTotals(rows: ProjectTimeEntry[]) { return rows.reduce((total, row) => ({ seconds: total.seconds + row.seconds, amountMinor: total.amountMinor + (row.rateMissing ? 0 : row.amountMinor), unpriced: total.unpriced + Number(!!row.rateMissing) }), { seconds: 0, amountMinor: 0, unpriced: 0 }); }
// 기능 : 하루 또는 긴 기간의 균등 구간에 원시 초를 배정하여 그래프에서 날짜를 누락하지 않는다.
export function timeBars(rows: TimeRow[], from: string, to: string) {
  const days = rows.map(row => row.day).sort(); const first = from || days[0] || "2024-01-23"; const last = to || days.at(-1) || "2024-02-06"; const start = Date.parse(first + "T00:00:00Z"); const span = Math.max(1, Math.round((Date.parse(last + "T00:00:00Z") - start) / 86400000) + 1); const size = Math.ceil(span / 31); const bars = Array.from({ length: Math.ceil(span / size) }, (_, index) => ({ day: new Date(start + index * size * 86400000).toISOString().slice(0, 10), seconds: 0 }));
  for (const row of rows) { const index = Math.floor((Date.parse(row.day + "T00:00:00Z") - start) / 86400000 / size); if (index >= 0 && index < bars.length) bars[index]!.seconds += row.seconds; } return bars;
}
