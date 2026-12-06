import { expect, it } from "vitest";
import { ledgerScope, setupLedger, signal } from "@/test/bookkeeping";
import { emptyExpenseFilters, selectExpenseRows } from "../model/expense-filters";
import { ledgerView } from "../model/bookkeeping-values";
import { expenseImportCommands } from "./expense-import-commands";
import type { CsvImportInput } from "../model/expense-csv";
// 기능 : 원본 파일과 별개인 정상·경계 가상 CSV를 메모리로만 구성한다.
function input(text = "Imported,10.25,2024-02-06,true,USD\nImported,2.75,2024-02-06,,USD"): CsvImportInput { return { fileId: "file:version-one", fileName: "virtual.csv", text: `Name,Amount,Date,Billable,Currency\n${text}`, mapping: { Name: "column:0", Amount: "column:1", Date: "column:2", Billable: "column:3", Currency: "column:4" } }; }
// 기능 : 오류는 전부 미저장이고 수정한 새 요청만 기존 비용 저장 계약으로 확정한다.
it("G78 rejects any invalid row atomically and re-reads actual expense IDs after correction", async () => {
  const { store, scope } = setupLedger(); const before = await store.read(scope, signal());
  await expect(store.importExpenses(scope, input("Good,1,2024-01-01,,USD\nBad,0,2024-01-01,,USD"), "invalid", signal())).rejects.toThrow("failed");
  expect((await store.read(scope, signal())).expenses).toEqual(before.expenses);
  const receipt = await store.importExpenses(scope, input(), "fixed", signal()), saved = await store.readExpenseImport(scope, receipt.id, signal());
  expect(saved.receipt).toEqual(receipt); expect(saved.expenses.map(row => row.id)).toEqual(receipt.expenseIds); expect(new Set(receipt.expenseIds).size).toBe(2);
  expect(saved.expenses[0]).toMatchObject({ amountMinor: 1025, categoryId: null, projectId: null, clientId: null, personal: false, reimbursed: false, recurring: null, note: "", attachment: null, billingStatus: "unbilled", importSource: { requestId: "fixed", fileId: "file:version-one", recordId: "record:2", line: 2 } });
});
// 기능 : 실패·동시 재시도의 최초 파일·매핑·요청을 고정하고 의도적인 동일 내용 추가만 별도 저장한다.
it("G78 deduplicates a request, freezes the first snapshot and permits explicit new identical imports", async () => {
  const { store, scope } = setupLedger(); const before = await store.read(scope, signal()); store.setScenario("write-error");
  const original = input(); await expect(store.importExpenses(scope, original, "same", signal())).rejects.toThrow("preserved"); original.text = input("Changed,99,2024-01-01,,EUR").text;
  const [a, b] = await Promise.all([store.importExpenses(scope, original, "same", signal()), store.importExpenses(scope, input(), "same", signal())]); expect(a).toEqual(b);
  const saved = await store.readExpenseImport(scope, a.id, signal()); expect(saved.expenses.map(row => row.amountMinor)).toEqual([1025, 275]);
  const next = await store.importExpenses(scope, { ...input(), fileName: "renamed.csv", fileId: "version-two" }, "intentional", signal()); expect(next.expenseIds.some(id => a.expenseIds.includes(id))).toBe(false);
  expect((await store.read(scope, signal())).expenses.length).toBe(before.expenses.length + 4);
  a.expenseIds.length = 0; expect((await store.readExpenseImport(scope, "same", signal())).receipt.expenseIds).toHaveLength(2);
});
// 기능 : 취소·작업공간·권한·시나리오 교체 전 요청은 장부를 변경하지 않는다.
it("G78 cancels stale writes and isolates receipts by actor and workspace", async () => {
  const { store, scope, runtime } = setupLedger(); const before = await store.read(scope, signal()); store.setScenario("slow");
  const controller = new AbortController(), canceled = store.importExpenses(scope, input(), "cancel", controller.signal); controller.abort(); await expect(canceled).rejects.toMatchObject({ name: "AbortError" });
  const stale = store.importExpenses(scope, input(), "stale", signal()); runtime.setWorkspace("studio-a-two"); await expect(stale).rejects.toMatchObject({ name: "AbortError" });
  await expect(store.readExpenseImport(ledgerScope(runtime), "stale", signal())).rejects.toThrow("unavailable"); runtime.setWorkspace("studio-a"); const owner = ledgerScope(runtime);
  expect((await store.read(owner, signal())).expenses).toEqual(before.expenses);
  await store.importExpenses(owner, input(), "owner", signal()); const session = runtime.getSnapshot().session!; runtime.openSession({ ...session, role: "member", memberships: { "studio-a": { role: "member" } } });
  await expect(store.importExpenses(ledgerScope(runtime), input(), "member", signal())).rejects.toThrow("owner");
  store.setScenario("denied"); await expect(store.readExpenseImport(ledgerScope(runtime), "owner", signal())).rejects.toThrow("unavailable");
});
// 기능 : 저장 후 조회 실패/취소는 확정 비용을 보존하며 재조회가 중복 저장하지 않는다.
it("G78 preserves committed IDs through a read failure or canceled readback", async () => {
  const { store, scope } = setupLedger(); store.setScenario("read-error"); const receipt = await store.importExpenses(scope, input(), "committed", signal());
  await expect(store.readExpenseImport(scope, receipt.id, signal())).rejects.toThrow("load");
  const first = await store.readExpenseImport(scope, receipt.id, signal()); store.setScenario("slow"); const controller = new AbortController(), pending = store.readExpenseImport(scope, receipt.id, controller.signal); controller.abort(); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  store.setScenario("normal"); expect(await store.readExpenseImport(scope, receipt.id, signal())).toEqual(first);
});
// 기능 : 새 비용만 목록·합계·새 내보내기에 반영하고 기존 snapshot·입금·다른 도메인을 보존한다.
it("G78 shares expense IDs with filters and totals while preserving prepared CSV and all original data", async () => {
  const { store, scope, invoices, projects } = setupLedger(), filters = { ...emptyExpenseFilters, from: "2024-02-01", to: "2024-02-29", currency: "USD" };
  const before = await store.read(scope, signal()), invoiceBefore = await invoices.read(scope, signal()), projectBefore = await projects.read(scope, signal());
  const exportBefore = await store.prepareExpenseExport(scope, filters, "export-before", signal());
  const receipt = await store.importExpenses(scope, input(), "connected", signal()), after = await store.read(scope, signal());
  expect(after.expenses.filter(row => !receipt.expenseIds.includes(row.id))).toEqual(before.expenses); expect(after.categories).toEqual(before.categories); expect(after.incomes).toEqual(before.incomes); expect(after.includePersonal).toBe(before.includePersonal);
  expect((await invoices.read(scope, signal())).documents).toEqual(invoiceBefore.documents); expect(await projects.read(scope, signal())).toEqual(projectBefore);
  const choices = await store.expenseChoices(scope, signal()); expect(selectExpenseRows(after, filters, choices).filter(row => receipt.expenseIds.includes(row.id))).toHaveLength(2);
  expect(selectExpenseRows(after, { ...filters, currency: "EUR" }, choices).filter(row => receipt.expenseIds.includes(row.id))).toHaveLength(0);
  const period = { from: "2024-02-01", to: "2024-02-29", currency: "USD" as const }; expect(ledgerView(after, period).expenseMinor - ledgerView(before, period).expenseMinor).toBe(1300);
  expect(await store.readExpenseExport(scope, "export-before", signal())).toEqual(exportBefore);
  expect((await store.prepareExpenseExport(scope, filters, "export-after", signal())).rows.filter(row => receipt.expenseIds.includes(row.expenseId))).toHaveLength(2);
  expect((await store.readBankStatus(scope, signal())).connectionId).toBeNull();
});
// 기능 : 재진입 뒤 가져오기 영수증과 접근 차수별 준비 CSV의 서로 다른 수명을 검증한다.
it("G78 preserves import receipts across same-account reentry but scopes prepared lookups to the access revision", async () => {
  const { store, scope, runtime } = setupLedger();
  const prepared = await store.prepareExpenseExport(scope, emptyExpenseFilters, "prepared", signal()), csv = prepared.csv;
  const receipt = await store.importExpenses(scope, input(), "retained", signal()), saved = await store.readExpenseImport(scope, receipt.id, signal());
  runtime.setSession(null); runtime.setSession("preview-a"); const next = ledgerScope(runtime);
  expect(await store.readExpenseImport(next, receipt.id, signal())).toEqual(saved);
  expect(await store.importExpenses(next, input("Changed,99,2024-01-01,,EUR"), receipt.id, signal())).toEqual(receipt);
  await expect(store.readExpenseExport(next, "prepared", signal())).rejects.toThrow("unavailable"); expect(prepared.csv).toBe(csv);
  const fresh = await store.prepareExpenseExport(next, emptyExpenseFilters, "new-export", signal()); expect(fresh.rows.filter(row => receipt.expenseIds.includes(row.expenseId))).toHaveLength(2);
  saved.expenses[0]!.importSource!.line = 999; saved.expenses[0]!.name = "mutated";
  expect((await store.readExpenseImport(next, receipt.id, signal())).expenses[0]).toMatchObject({ name: "Imported", importSource: { line: 2 } });
  runtime.setSession("preview-b"); await expect(store.readExpenseImport(ledgerScope(runtime), receipt.id, signal())).rejects.toThrow("unavailable");
  runtime.setSession("preview-a"); runtime.reset(); runtime.setSession("preview-a"); await expect(store.readExpenseImport(ledgerScope(runtime), receipt.id, signal())).rejects.toThrow("unavailable");
});
// 기능 : 취소한 쓰기가 일회 실패를 소비하지 않고 일부 비용 소실을 정상 결과로 숨기지 않는지 확인한다.
it("G78 preserves the one-shot write failure on abort and rejects incomplete receipt lookup", async () => {
  const { store, scope } = setupLedger(); store.setScenario("write-error");
  const controller = new AbortController(), pending = store.importExpenses(scope, input(), "aborted", controller.signal); controller.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  await expect(store.importExpenses(scope, input(), "first-valid", signal())).rejects.toThrow("preserved");
  const receipt = await store.importExpenses(scope, input(), "first-valid", signal());
  expect((await store.readExpenseImport(scope, receipt.id, signal())).expenses).toHaveLength(2);
  const data = await store.read(scope, signal()); let id = 1000;
  const commands = expenseImportCommands({ data: () => data, read: async () => data, assertScope: () => {}, wait: async () => {}, failWrite: () => {}, publish: () => {}, nextId: () => ++id });
  const local = await commands.importExpenses(scope, input(), "incomplete", signal());
  data.expenses = data.expenses.filter(row => row.id !== local.expenseIds[0]);
  await expect(commands.readExpenseImport(scope, local.id, signal())).rejects.toThrow("could not be read");
  expect(await commands.importExpenses(scope, input(), local.id, signal())).toEqual(local);
  expect(data.expenses.filter(row => local.expenseIds.includes(row.id))).toHaveLength(1);
});
