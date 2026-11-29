import { expect, it } from "vitest";
import { setupLedger, signal } from "@/test/bookkeeping";
import { emptyExpenseFilters as empty, expenseFilterPatch, filterAmount, readExpenseFilters, selectExpenses, validateExpenseFilters } from "./expense-filters";
import { expenseDateRange } from "./expense-date-range";
// 기능 : 원본의 무결과/조건 해제와 복수 분류·ID 관계·금액 경계를 원본 불변 상태에서 검증한다.
it("G66 filters by IDs, inclusive dates, exact zero and independent currency without modifying records", async () => {
  const { store, scope } = setupLedger(); const data = await store.read(scope, signal()), before = structuredClone(data), choices = await store.expenseChoices(scope, signal()); const ads = data.categories.find(row => row.name === "Advertising")!.id;
  const filtered = { ...empty, from: "2024-01-07", to: "2024-02-06", status: "Non-billable" };
  expect(selectExpenses(data, filtered, choices).rows.map(row => row.name)).toEqual(["Lunch", "Prints"]); expect(selectExpenses(data, { ...filtered, categories: [ads], receipt: "yes" }, choices).total).toBe(0);
  expect(selectExpenses(data, { ...empty, categories: [ads, data.expenses[0]!.categoryId!], sort: "amount", direction: "desc" }, choices).rows.map(row => row.amountMinor)).toEqual([12500, 3000, 1000]);
  expect(selectExpenses(data, { ...empty, currency: "USD", min: "0", max: "10.00", from: "2024-02-01", to: "2024-02-01" }, choices).total).toBe(1); expect(selectExpenses(data, { ...empty, currency: "EUR" }, choices).total).toBe(0);
  expect(() => validateExpenseFilters({ ...empty, min: "0" })).toThrow("currency"); expect(() => validateExpenseFilters({ ...empty, currency: "USD", min: "10", max: "0" })).toThrow("Minimum"); expect(filterAmount("")).toBeNull(); expect(filterAmount("0")).toBe(0); for (const value of ["-1", "1.111", "1e2", "9999999999"]) expect(() => filterAmount(value)).toThrow();
  expect(() => selectExpenses(data, { ...empty, categories: ["other:category"] }, choices)).toThrow("workspace"); const project = choices.projects[0]!; expect(() => selectExpenses(data, { ...empty, project: project.id, client: "foreign" }, choices)).toThrow("Client");
  const url = new URLSearchParams(Object.entries(expenseFilterPatch(filtered)).filter((pair): pair is [string, string] => pair[1] !== null)); expect(readExpenseFilters(url.toString())).toEqual(filtered); expect(data).toEqual(before); expect((await store.read(scope, signal())).expenses).toEqual(before.expenses);
});
// 기능 : UTC 자정·윤년·월말·기간 양끝과 25건 페이지 선택의 목 계산 정책을 검증한다.
it("G66 handles UTC and leap-year presets and pages without using display indexes as IDs", async () => {
  expect(expenseDateRange("Last 30 Days", Date.parse("2024-02-06T23:59:59Z"))).toEqual({ from: "2024-01-07", to: "2024-02-06" }); expect(expenseDateRange("Last Month", Date.parse("2024-03-01T00:00:00Z"))).toEqual({ from: "2024-02-01", to: "2024-02-29" }); expect(expenseDateRange("Last 6 Months", Date.parse("2024-08-31T00:00:00Z")).from).toBe("2024-02-29");
  const { store, scope } = setupLedger(); const data = await store.read(scope, signal()), choices = await store.expenseChoices(scope, signal()); data.expenses = Array.from({ length: 30 }, (_, i) => ({ ...data.expenses[0]!, id: `page-${i}` })); const second = selectExpenses(data, { ...empty, page: "2" }, choices); expect(second.pages).toBe(2); expect(second.rows.map(row => row.id)).toEqual(["page-25", "page-26", "page-27", "page-28", "page-29"]);
});
