import { ledgerCurrencies, ledgerDay } from "./bookkeeping-values";
import type { LedgerData } from "./bookkeeping-types";
export const expenseStatuses = ["Uncategorized", "Billable, reimbursed", "Billable, not-reimbursed", "Non-billable", "Recurring", "Questionable Deduction"] as const;
export type ExpenseFilters = { from: string; to: string; currency: string; status: string; categories: string[]; client: string; project: string; min: string; max: string; receipt: string; search: string; sort: string; direction: string; page: string };
export type ExpenseChoices = { clients: { id: string; name: string }[]; projects: { id: string; name: string; clientId: string }[] };
export const emptyExpenseFilters: ExpenseFilters = { from: "", to: "", currency: "", status: "", categories: [], client: "", project: "", min: "", max: "", receipt: "", search: "", sort: "", direction: "asc", page: "1" };
export const expenseFilterKeys = ["from", "to", "currency", "estatus", "ecategory", "eclient", "eproject", "emin", "emax", "ereceipt", "eq", "esort", "edir", "epage"];
// 기능 : URL 원문을 보존하여 잘못된 조건을 빈 결과로 숨기지 않는다.
export function readExpenseFilters(search: string): ExpenseFilters { const p = new URLSearchParams(search); return { from: p.get("from") ?? "", to: p.get("to") ?? "", currency: p.get("currency") ?? "", status: p.get("estatus") ?? "", categories: (p.get("ecategory") ?? "").split(",").filter(Boolean), client: p.get("eclient") ?? "", project: p.get("eproject") ?? "", min: p.get("emin") ?? "", max: p.get("emax") ?? "", receipt: p.get("ereceipt") ?? "", search: p.get("eq") ?? "", sort: p.get("esort") ?? "", direction: p.get("edir") ?? "asc", page: p.get("epage") ?? "1" }; }
// 기능 : 필터 조건만 직렬화하고 다른 query·hash·state는 호출자에게 보존시킨다.
export function expenseFilterPatch(f: ExpenseFilters): Record<string, string | null> { return Object.fromEntries(expenseFilterKeys.map((key, i) => [key, [f.from, f.to, f.currency, f.status, f.categories.join(","), f.client, f.project, f.min, f.max, f.receipt, f.search, f.sort, f.direction === "asc" ? "" : f.direction, f.page === "1" ? "" : f.page][i] || null])); }
// 기능 : 빈 금액과 실제 0을 구분하며 표시 문자열을 정수 minor 단위로 검증한다.
export function filterAmount(value: string) { if (value === "") return null; if (!/^\d{1,9}(\.\d{1,2})?$/.test(value)) throw new Error("Enter a non-negative amount with up to two decimals."); return Math.round(Number(value) * 100); }
// 기능 : 날짜·금액·선택 ID 관계를 검증하고 혼합 통화에 금액 조건을 적용하지 않는다.
export function validateExpenseFilters(f: ExpenseFilters, data?: LedgerData, choices?: ExpenseChoices) {
  if ((f.from && !ledgerDay(f.from)) || (f.to && !ledgerDay(f.to)) || (f.from && f.to && f.from > f.to)) throw new Error("Choose a valid date range.");
  if ((f.currency && !(ledgerCurrencies as readonly string[]).includes(f.currency)) || (f.status && !(expenseStatuses as readonly string[]).includes(f.status)) || !["", "yes", "no"].includes(f.receipt) || !["", "name", "day", "category", "amount"].includes(f.sort) || !["asc", "desc"].includes(f.direction) || !/^[1-9]\d{0,5}$/.test(f.page) || f.search.length > 200) throw new Error("Invalid expense filter URL or selection.");
  const min = filterAmount(f.min), max = filterAmount(f.max); if (min !== null && max !== null && min > max) throw new Error("Minimum amount must not exceed maximum amount."); if ((min !== null || max !== null) && !f.currency) throw new Error("Choose a currency before comparing amounts.");
  if (data && f.categories.some(id => !data.categories.some(row => row.id === id))) throw new Error("A category is unavailable in this workspace.");
  if (choices && ((f.client && !choices.clients.some(row => row.id === f.client)) || (f.project && !choices.projects.some(row => row.id === f.project && (!f.client || row.clientId === f.client))))) throw new Error("Client and project must belong to the same workspace and client.");
}
// 기능 : 공통 저장소를 변경하지 않고 확정 조건·정렬에 맞는 전체 비용을 선택한다.
export function selectExpenseRows(data: LedgerData, f: ExpenseFilters, choices: ExpenseChoices) {
  validateExpenseFilters(f, data, choices); const min = filterAmount(f.min), max = filterAmount(f.max);
  const rows = data.expenses.filter(row => (data.includePersonal || !row.personal) && (!f.from || row.day >= f.from) && (!f.to || row.day <= f.to) && (!f.currency || row.currency === f.currency) && (!f.categories.length || f.categories.includes(row.categoryId ?? "")) && (!f.client || row.clientId === f.client) && (!f.project || row.projectId === f.project) && (min === null || row.amountMinor >= min) && (max === null || row.amountMinor <= max) && (!f.receipt || row.hasReceipt === (f.receipt === "yes")) && row.name.toLocaleLowerCase("en-US").includes(f.search.trim().toLocaleLowerCase("en-US")) && (!f.status || ({ "Uncategorized": !row.categoryId, "Billable, reimbursed": row.billable && row.reimbursed, "Billable, not-reimbursed": row.billable && !row.reimbursed, "Non-billable": !row.billable, "Recurring": !!row.recurring, "Questionable Deduction": row.questionableDeduction === true }[f.status])));
  // 기능 : 동률은 ID로 안정화하며 통화가 다른 금액은 통화 코드별로 분리 정렬한다.
  function compare(a: typeof rows[number], b: typeof rows[number]) { const category = (id: string | null) => data.categories.find(row => row.id === id)?.name ?? ""; const value = f.sort === "amount" ? a.currency.localeCompare(b.currency) || a.amountMinor - b.amountMinor : f.sort === "category" ? category(a.categoryId).localeCompare(category(b.categoryId)) : f.sort === "day" ? a.day.localeCompare(b.day) : a.name.localeCompare(b.name); return (value || a.id.localeCompare(b.id)) * (f.direction === "desc" ? -1 : 1); }
  if (f.sort) rows.sort(compare); return rows;
}

// 기능 : 공통 전체 결과에서 목록에 표시할 25건 페이지와 전체 건수를 분리한다.
export function selectExpenses(data: LedgerData, filters: ExpenseFilters, choices: ExpenseChoices) {
  const rows = selectExpenseRows(data, filters, choices), total = rows.length;
  return { total, rows: rows.slice((Number(filters.page) - 1) * 25, Number(filters.page) * 25), pages: Math.max(1, Math.ceil(total / 25)) };
}
