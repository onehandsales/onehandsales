import { expect, it } from "vitest";
import { setupLedger, ledgerScope, signal } from "@/test/bookkeeping";
import { expenseValues, initialExpense, ledgerAmount } from "../model/expense-values";
// 기능 : placeholder·유효 날짜·정수 반복·금액 경계를 거래 저장 전에 검증한다.
it("G64 distinguishes placeholders, zero, invalid dates and 30 days from calendar months", () => {
  const draft = initialExpense(Date.parse("2024-02-06T23:59:59Z")); expect(draft).toMatchObject({ amount: "", interval: "", day: "2024-02-06" });
  for (const value of ["", "0", "-1", "1.001", "1000000000", "1e2"]) expect(() => ledgerAmount(value)).toThrow(); expect(ledgerAmount("0.01")).toBe(1);
  const valid = { ...draft, name: "Travel", amount: "125", recurring: true, interval: "30", unit: "days" as const };
  for (const interval of ["", "0", "-1", "1.5", "10000"]) expect(() => expenseValues({ ...valid, interval })).toThrow("greater than 0");
  expect(() => expenseValues({ ...valid, day: "2024-02-30" })).toThrow("valid date"); expect(expenseValues(valid)).toMatchObject({ day: "2024-02-06", recurring: { interval: 30, unit: "days" } }); expect(expenseValues({ ...valid, recurring: false })).toMatchObject({ recurring: null });
});
// 기능 : 실패·동시 재시도는 최초 비용만 만들고 의도적인 추가는 독립 ID로 저장한다.
it("G64 persists the initial expense and category/project IDs once without changing connected originals", async () => {
  const { store, scope, invoices, projects } = setupLedger(); const before = await store.read(scope, signal()); const invoiceBefore = await invoices.read(scope, signal()); const projectBefore = projects.current(scope, "studio-a:team-project-2");
  const category = await store.createCategory(scope, { name: "Travel", color: "#f3322c" }, "category", signal()); const input = { ...initialExpense(Date.parse("2024-02-06Z")), name: "Travel", amount: "125", categoryId: category.id, projectId: "studio-a:team-project-2", billable: true, attachment: { id: "ledger-file:test", name: "receipt.png", file: new Blob(["image"], { type: "image/png" }) }, note: "Travel notes\nLocal", recurring: true, interval: "30", unit: "days" as const };
  store.setScenario("write-error"); await expect(store.createExpense(scope, input, "expense", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).expenses).toEqual(before.expenses);
  const [first, duplicate] = await Promise.all([store.createExpense(scope, { ...input, amount: "999" }, "expense", signal()), store.createExpense(scope, input, "expense", signal())]); expect(first).toEqual(duplicate); expect(first).toMatchObject({ amountMinor: 12500, day: "2024-02-06", categoryId: category.id, clientId: projectBefore!.clientId, projectId: projectBefore!.id, recurring: { interval: 30, unit: "days" }, note: input.note });
  expect(first.attachment?.file.size).toBe(5); first.attachment!.name = "external mutation"; expect((await store.read(scope, signal())).expenses.find(row => row.id === first.id)!.attachment!.name).toBe("receipt.png"); first.attachment!.name = "receipt.png";
  const second = await store.createExpense(scope, input, "intentional", signal()); expect(second.id).not.toBe(first.id); const rows = (await store.read(scope, signal())).expenses; expect(rows).toHaveLength(before.expenses.length + 2); expect(rows.find(row => row.id === first.id)).toEqual(first); expect((await invoices.read(scope, signal())).documents).toEqual(invoiceBefore.documents); expect(projects.current(scope, projectBefore!.id)).toEqual(projectBefore);
});
// 기능 : 개인 비용의 숨겨진 업무 연결과 취소·권한·다른 작업공간의 대상 연결을 차단한다.
it("G64 cancels abandoned creation and rejects cross-workspace relations without creating recurrences", async () => {
  const { store, scope, runtime } = setupLedger(); const input = { ...initialExpense(Date.parse("2024-02-06Z")), name: "Same", amount: "10", billable: true, projectId: "studio-a:team-project-2" };
  await expect(store.createExpense(scope, { ...input, categoryId: "studio-a:ledger-category:personal" }, "business-personal", signal())).rejects.toThrow("business category");
  await expect(store.createExpense(scope, { ...input, projectId: "foreign:project" }, "foreign", signal())).rejects.toThrow("unavailable"); await expect(store.createExpense(scope, { ...input, categoryId: "foreign:category" }, "category", signal())).rejects.toThrow("unavailable");
  const personal = await store.createExpense(scope, { ...input, personal: true }, "personal", signal()); expect(personal).toMatchObject({ personal: true, billable: false, projectId: null, clientId: null }); expect(personal.categoryId).toContain("personal");
  store.setScenario("slow"); const controller = new AbortController(); const canceled = store.createExpense(scope, input, "cancel", controller.signal); controller.abort(); await expect(canceled).rejects.toMatchObject({ name: "AbortError" });
  const late = store.createExpense(scope, input, "scope", signal()); runtime.setWorkspace("studio-a-two"); await expect(late).rejects.toMatchObject({ name: "AbortError" }); expect((await store.read(ledgerScope(runtime), signal())).expenses.some(row => row.id === personal.id)).toBe(false);
});
