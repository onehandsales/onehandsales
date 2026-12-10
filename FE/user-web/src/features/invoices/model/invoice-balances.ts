import type { InvoiceRecord } from "./invoice-types";

// 기능 : 같은 청구 원본의 잔액·기한 경과·입금액을 고객과 프로젝트 요약에서 공통 집계한다.
export function invoiceBalances(rows: InvoiceRecord[], today: string) {
  return rows.reduce((sum, row) => {
    const balance = Math.max(0, row.totalMinor - row.paidMinor);
    sum[row.due < today ? "overdue" : "outstanding"] += balance;
    sum.paid += row.paidMinor;
    return sum;
  }, { outstanding: 0, overdue: 0, paid: 0 });
}
