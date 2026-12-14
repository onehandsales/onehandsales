export const expensePresets = ["Last 30 Days", "This Month", "Last Month", "Last 90 Days", "Last 3 Months", "Last 6 Months", "Last 12 Months", "This Year", "Last Year"] as const;
// 기능 : 원본 미확인 경계를 UTC 달력일 양끝 포함 목 정책으로 계산하며 시계를 주입받는다.
export function expenseDateRange(label: string, now: number) {
  const today = new Date(now); const y = today.getUTCFullYear(), m = today.getUTCMonth(), d = today.getUTCDate(); let from = new Date(Date.UTC(y, m, d)), to = new Date(from);
  if (label === "Last 30 Days" || label === "Last 90 Days") from.setUTCDate(d - (label === "Last 30 Days" ? 30 : 90));
  else if (label === "This Month") from = new Date(Date.UTC(y, m, 1));
  else if (label === "Last Month") { from = new Date(Date.UTC(y, m - 1, 1)); to = new Date(Date.UTC(y, m, 0)); }
  else if (/Last (3|6|12) Months/.test(label)) { const months = Number(label.split(" ")[1]); from = new Date(Date.UTC(y, m - months, 1)); from.setUTCDate(Math.min(d, new Date(Date.UTC(y, m - months + 1, 0)).getUTCDate())); }
  else if (label === "This Year") from = new Date(Date.UTC(y, 0, 1));
  else if (label === "Last Year") { from = new Date(Date.UTC(y - 1, 0, 1)); to = new Date(Date.UTC(y - 1, 11, 31)); }
  else throw new Error("Unknown date preset."); return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}
