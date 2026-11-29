import { expect, it } from "vitest";
import { setupLedger, ledgerScope, signal } from "@/test/bookkeeping";
import { incomeValues, initialIncome } from "../model/income-values";
import { ledgerView } from "../model/bookkeeping-values";
const period = { from: "2024-01-01", to: "2024-02-06", currency: "USD" as const };
const input = { ...initialIncome(Date.parse("2024-02-06T23:59:59Z")), name: "Payout from Upwork", amount: "100", day: "2024-02-01" };
// 기능 : placeholder·실제 0·소수·윤년·미래일·세후 라벨의 독립적인 목 검증 경계를 확인한다.
it("G67 validates manual income without inventing tax or currency calculations", () => {
  expect(initialIncome(Date.parse("2024-02-06T23:59:59Z"))).toMatchObject({ amount: "", name: "", day: "2024-02-06" });
  for (const amount of ["", " ", "0", "-1", "1.001", "1e2", "1000000000"]) expect(() => incomeValues({ ...input, amount })).toThrow();
  for (const name of ["", " ", "x".repeat(201)]) expect(() => incomeValues({ ...input, name })).toThrow();
  for (const day of ["", "2024-02-30", "2023-02-29", "2101-01-01"]) expect(() => incomeValues({ ...input, day })).toThrow();
  expect(incomeValues({ ...input, tax: "after", amount: "0.01", day: "2028-02-29", currency: "EUR" })).toMatchObject({ amountMinor: 1, tax: "after", currency: "EUR", day: "2028-02-29" });
});
// 기능 : 최초 입력·중복 요청·의도적 추가·삭제 재시도와 같은 기간 합계를 함께 검증한다.
it("G67 pins initial creates and deletes, retains independent duplicates and updates shared totals", async () => {
  const { store, scope } = setupLedger(); const before = await store.read(scope, signal());
  store.setScenario("write-error"); await expect(store.createIncome(scope, input, "create", signal())).rejects.toThrow("preserved");
  const [first, duplicate] = await Promise.all([store.createIncome(scope, { ...input, amount: "999" }, "create", signal()), store.createIncome(scope, input, "create", signal())]); expect(first).toEqual(duplicate); expect(first.amountMinor).toBe(10000);
  const other = await store.createIncome(scope, input, "intentional", signal()); expect(other.id).not.toBe(first.id);
  await store.createIncome(scope, { ...input, currency: "EUR" }, "eur", signal()); await store.createIncome(scope, { ...input, day: "2024-03-01" }, "outside", signal());
  expect(ledgerView(await store.read(scope, signal()), period).manualMinor).toBe(30000);
  store.setScenario("write-error"); await expect(store.deleteIncome(scope, first.id, "delete", signal())).rejects.toThrow("preserved");
  const [removed, replay] = await Promise.all([store.deleteIncome(scope, other.id, "delete", signal()), store.deleteIncome(scope, first.id, "delete", signal())]); expect(removed).toBe(first.id); expect(replay).toBe(first.id);
  const after = await store.read(scope, signal()); expect(after.incomes.some(row => row.id === first.id)).toBe(false); expect(after.incomes.some(row => row.id === other.id)).toBe(true); expect(ledgerView(after, period).manualMinor).toBe(20000); expect(after.expenses).toEqual(before.expenses); expect(after.categories).toEqual(before.categories);
  await store.createIncome(scope, input, "create", signal()); expect((await store.read(scope, signal())).incomes.some(row => row.id === first.id)).toBe(false);
});
// 기능 : 수기 삭제는 부분납 원본과 Paid·잔액을 보존하고 읽기 전용 투영을 제거할 수 없다.
it("G67 keeps receipt projection distinct and cannot reverse or double count invoice receipts", async () => {
  const { store, scope, invoices } = setupLedger(); const created = await invoices.create(scope, { ...invoices.initialDraft(scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2" }, "invoice", signal());
  const invoice = await invoices.updateDocument(scope, created.id, created.revision, { ...created, content: { ...created.content, items: [{ id: `${created.id}:item:local`, name: "Work", description: "", quantity: "1", price: "70.04", unit: "item", service: null }] } }, "content", signal());
  const receipt = { amount: "20.00", method: "cash" as const, day: "2024-02-06", note: "", notify: false, message: "" };
  const partial = await invoices.recordPayment(scope, invoice.id, invoice.revision, receipt, "part", signal()); await invoices.recordPayment(scope, invoice.id, partial.revision, { ...receipt, amount: "50.04" }, "full", signal());
  const before = await invoices.read(scope, signal()); const manual = await store.createIncome(scope, { ...input, name: `Invoice ${invoice.number}`, amount: "20.00", day: receipt.day }, "same-display", signal());
  const data = await store.read(scope, signal()); expect(data.incomes.filter(row => row.receiptId)).toHaveLength(2); expect(data.incomes.filter(row => row.receiptId).every(row => row.tax === null)).toBe(true); expect(ledgerView(data, period)).toMatchObject({ paidMinor: 7004, manualMinor: 12000 }); expect(await store.read(scope, signal())).toEqual(data);
  await expect(store.deleteIncome(scope, data.incomes.find(row => row.receiptId)!.id, "receipt", signal())).rejects.toThrow("cannot be deleted");
  await store.deleteIncome(scope, manual.id, "manual", signal()); expect(ledgerView(await store.read(scope, signal()), period)).toMatchObject({ paidMinor: 7004, manualMinor: 10000 }); expect((await invoices.read(scope, signal())).documents).toEqual(before.documents);
});
// 기능 : 이탈·권한·작업공간 전환·Reset에서 늦은 생성과 삭제를 차단한다.
it("G67 aborts abandoned mutations and isolates workspace ownership and memory lifetime", async () => {
  const { store, scope, runtime } = setupLedger(); const saved = await store.createIncome(scope, input, "save", signal());
  store.setScenario("slow"); const controller = new AbortController(); const canceled = store.deleteIncome(scope, saved.id, "cancel", controller.signal); controller.abort(); await expect(canceled).rejects.toMatchObject({ name: "AbortError" });
  const late = store.createIncome(scope, input, "late", signal()); runtime.setWorkspace("studio-a-two"); await expect(late).rejects.toMatchObject({ name: "AbortError" }); await expect(store.deleteIncome(ledgerScope(runtime), saved.id, "foreign", signal())).rejects.toThrow("unavailable");
  runtime.setWorkspace("studio-a"); expect((await store.read(ledgerScope(runtime), signal())).incomes.some(row => row.id === saved.id)).toBe(true);
  const owner = runtime.getSnapshot().session!; runtime.openSession({ ...owner, role: "member", memberships: { "studio-a": { role: "member" } } }); await expect(store.deleteIncome(ledgerScope(runtime), saved.id, "member", signal())).rejects.toThrow("owner"); await expect(store.createIncome(ledgerScope(runtime), input, "member", signal())).rejects.toThrow("owner");
  runtime.reset(); runtime.setSession("preview-a"); expect((await store.read(ledgerScope(runtime), signal())).incomes.some(row => row.id === saved.id)).toBe(false);
});
