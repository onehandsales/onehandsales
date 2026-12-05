import { dashboardDay } from "./dashboard-values";
export type DashboardRange = { from: string; to: string };
// 기능 : UTC 날짜 양끝과 최대 366일 범위를 검증하고 잘못된 URL을 명시적으로 거부한다.
export function dashboardRangeValid(range: DashboardRange) { return [range.from, range.to].every(day => /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= "1900-01-01" && day <= "2100-12-31" && Number.isFinite(Date.parse(day + "T00:00:00Z")) && dashboardDay(Date.parse(day + "T00:00:00Z")) === day) && range.from <= range.to && (Date.parse(range.to) - Date.parse(range.from)) / 86400000 < 366; }
