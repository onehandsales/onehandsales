import type { MessageKey } from "@/lib/i18n/messages";
import type { ExpenseDraft } from "./bookkeeping-types";
import type { expensePresets } from "./expense-date-range";
import type { expenseStatuses } from "./expense-filters";

// 기능 : 목 데이터와 주소의 값은 유지하고 기본 선택지 문구만 현재 언어로 표시한다.
export const statusLabels = {
  Uncategorized: "ledger.uncategorized",
  "Billable, reimbursed": "ledger.reimbursed",
  "Billable, not-reimbursed": "ledger.notReimbursed",
  "Non-billable": "ledger.nonBillableRow",
  Recurring: "ledger.recurring",
  "Questionable Deduction": "ledger.questionable",
} as const satisfies Record<(typeof expenseStatuses)[number], MessageKey>;

export const presetLabels = {
  "Last 30 Days": "ledger.recent30",
  "This Month": "ledger.thisMonth",
  "Last Month": "ledger.lastMonth",
  "Last 90 Days": "ledger.recent90",
  "Last 3 Months": "ledger.recent3mo",
  "Last 6 Months": "ledger.recent6mo",
  "Last 12 Months": "ledger.recent12mo",
  "This Year": "ledger.thisYear",
  "Last Year": "ledger.lastYear",
} as const satisfies Record<(typeof expensePresets)[number], MessageKey>;

export const unitLabels = {
  days: "ledger.dayUnits",
  weeks: "ledger.weekUnits",
  months: "ledger.monthUnits",
  years: "ledger.yearUnits",
} as const satisfies Record<Exclude<ExpenseDraft["unit"], "">, MessageKey>;

type GroupKey = Extract<MessageKey, `ledger.${string}Group` | "ledger.uncategorized">;
export const groupLabels: Readonly<Record<string, GroupKey | undefined>> = {
  "ADS & MARKETING": "ledger.adsGroup",
  PERSONAL: "ledger.personalGroup",
  "CONTRACT LABOR": "ledger.laborGroup",
  "EMPLOYEE BENEFITS": "ledger.benefitsGroup",
  "MEALS & ENTERTAINMENT": "ledger.mealsGroup",
  "OFFICE EXPENSES": "ledger.officeGroup",
  "OTHER EXPENSES": "ledger.otherGroup",
  "COMMISSIONS & FEES": "ledger.feesGroup",
  SERVICES: "ledger.servicesGroup",
  "RENT & EQUIPMENT": "ledger.rentGroup",
  TRAVEL: "ledger.travelGroup",
  VEHICLE: "ledger.vehicleGroup",
  COGS: "ledger.cogsGroup",
  UNCATEGORIZED: "ledger.uncategorized",
};
