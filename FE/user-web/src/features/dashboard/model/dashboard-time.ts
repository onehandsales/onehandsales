import { timeBilling, timeTotals, type TimeRow } from "@/features/time-tracking";
import { shiftDay } from "./dashboard-values";
// 기능 : 저장된 원시 초·금액과 청구 구분을 기간별로 읽고 실행 타이머·역사 합계를 섞지 않는다.
export function dashboardTime(entries: TimeRow[], from: string, to: string) {
  const rows = entries.filter(row => row.day >= from && row.day <= to);
  const billed = rows.filter(row => timeBilling(row) === "billed"), unbilled = rows.filter(row => timeBilling(row) === "unbilled"), nonbillable = rows.filter(row => timeBilling(row) === "nonbillable");
  const span = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
  const days = Array.from({ length: span }, (_, index) => { const day = shiftDay(from, index); return { day, billed: timeTotals(billed.filter(row => row.day === day)), unbilled: timeTotals(unbilled.filter(row => row.day === day)), nonbillable: timeTotals(nonbillable.filter(row => row.day === day)) }; });
  return { billed: timeTotals(billed), unbilled: timeTotals(unbilled), nonbillable: timeTotals(nonbillable), days, ids: rows.map(row => row.id) };
}
