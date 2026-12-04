import type { Scenario } from "@/features/preview";

export type LedgerCurrency = "USD" | "EUR" | "GBP";
export type LedgerCategory = { id: string; workspaceId: string; name: string; color: string; group: string; locked: boolean };
export type LedgerFile = { id: string; name: string; file: Blob };
export type LedgerExpense = { importSource?: { requestId: string; fileId: string; recordId: string; line: number }; id: string; workspaceId: string; revision: number; name: string; amountMinor: number; currency: LedgerCurrency; day: string; categoryId: string | null; personal: boolean; billable: boolean; reimbursed: boolean; projectId: string | null; clientId: string | null; recurring: { interval: number; unit: "days" | "weeks" | "months" | "years" } | null; note: string; hasReceipt: boolean; questionableDeduction?: boolean; billingStatus?: "unbilled" | "billed"; attachment?: LedgerFile | null };
export type LedgerIncome = { id: string; workspaceId: string; name: string; amountMinor: number; currency: LedgerCurrency; day: string; tax: "pre" | "after" | null; source: "manual" | "invoice"; invoiceId: string | null; receiptId: string | null; clientId: string | null; projectId: string | null };
export type LedgerData = { categories: LedgerCategory[]; expenses: LedgerExpense[]; incomes: LedgerIncome[]; includePersonal: boolean };
export type LedgerState = { version: number; contextRevision: number; scenario: Scenario };
export type LedgerPeriod = { from: string; to: string; currency: LedgerCurrency };
export type CategoryDraft = { name: string; color: string };
export type ExpenseDraft = { name: string; amount: string; currency: LedgerCurrency; day: string; categoryId: string; personal: boolean; billable: boolean; projectId: string; recurring: boolean; interval: string; unit: "" | NonNullable<LedgerExpense["recurring"]>["unit"]; note: string; attachment: LedgerFile | null };
export type ExpenseTarget = { id: string; revision: number };
export type BulkExpenseInput = { targets: ExpenseTarget[]; personal: boolean; categoryId: string | null };
