import { expect, it } from "vitest";
import { setupLedger, signal } from "@/test/bookkeeping";
import { initialExpense } from "../model/expense-values";
import { initialIncome } from "../model/income-values";
import { ledgerView } from "../model/bookkeeping-values";
import { readExpenseFilters, selectExpenses } from "../model/expense-filters";
// 기능 : 분류·첨부 비용·일괄 편집·필터·수기 수입 삭제를 같은 저장소에서 순서대로 연결한다.
it("G63–G67 keeps one ledger identity chain and preserves connected source records", async () => {
  const { store, scope, projects, clients, invoices } = setupLedger(); const before = await store.read(scope, signal()); const originalProjects = await projects.read(scope, signal()); const originalClients = await clients.read(scope, signal()); const originalInvoices = await invoices.read(scope, signal());
  const category = await store.createCategory(scope, { name: "Design Resources", color: "#f3322c" }, "category", signal());
  const expense = await store.createExpense(scope, { ...initialExpense(Date.parse("2024-02-06Z")), name: "Same name", amount: "12.34", categoryId: category.id, projectId: "studio-a:team-project-2", billable: true, recurring: true, interval: "30", unit: "days", attachment: { id: "ledger-file:connected", name: "receipt.png", file: new Blob(["image"], { type: "image/png" }) }, note: "Memo\n한글" }, "expense", signal());
  const data = await store.read(scope, signal()); expect(data.expenses.find(row => row.id === expense.id)?.categoryId).toBe(category.id); const target = before.expenses.find(row => row.name === "Lunch")!;
  await store.bulkExpenses(scope, { targets: [{ id: expense.id, revision: expense.revision }, { id: target.id, revision: target.revision }], personal: false, categoryId: category.id }, "bulk", signal());
  const after = await store.read(scope, signal()); const saved = after.expenses.find(row => row.id === expense.id)!; expect(saved).toMatchObject({ amountMinor: 1234, day: "2024-02-06", recurring: { interval: 30, unit: "days" }, note: "Memo\n한글", categoryId: category.id, clientId: expense.clientId, projectId: expense.projectId }); expect(saved.attachment?.file.size).toBe(5); expect(after.expenses.filter(row => row.id !== expense.id && row.id !== target.id)).toEqual(before.expenses.filter(row => row.id !== target.id));
  const filters = readExpenseFilters(`?ecategory=${encodeURIComponent(category.id)}&currency=USD&from=2024-02-06&to=2024-02-06&emin=12.34&emax=12.34&ereceipt=yes`); expect(selectExpenses(after, filters, await store.expenseChoices(scope, signal())).rows.map(row => row.id)).toEqual([expense.id]); expect(await store.read(scope, signal())).toEqual(after);
  const income = await store.createIncome(scope, { ...initialIncome(Date.parse("2024-02-06Z")), name: "Same name", amount: "12.34" }, "income", signal()); const period = { from: "2024-02-06", to: "2024-02-06", currency: "USD" as const }; expect(ledgerView(await store.read(scope, signal()), period)).toMatchObject({ manualMinor: 1234, expenseMinor: 1234, profitMinor: 0 }); await store.deleteIncome(scope, income.id, "delete", signal()); expect(ledgerView(await store.read(scope, signal()), period)).toMatchObject({ manualMinor: 0, expenseMinor: 1234, profitMinor: -1234 });
  expect(await projects.read(scope, signal())).toEqual(originalProjects); expect(await clients.read(scope, signal())).toEqual(originalClients); expect(await invoices.read(scope, signal())).toEqual(originalInvoices);
});
