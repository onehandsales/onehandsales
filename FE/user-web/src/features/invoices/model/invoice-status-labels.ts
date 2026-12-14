import type { InvoiceDocument } from "./invoice-types";

// 의미 : 프로젝트에서 청구서와 시간표를 보여줄 때 저장 상태의 번역을 공유한다.
export const invoiceStatusLabels = {
  Drafted: "projectDetail.drafted",
  Scheduled: "projectDetail.scheduled",
  Sent: "projectDetail.sent",
  Paid: "projectDetail.paid",
} as const satisfies Record<InvoiceDocument["status"], string>;
