import { expect, it, vi } from "vitest";
import { bulkExpenseCommands } from "./bulk-expense-commands";
import { setupLedger, signal } from "@/test/bookkeeping";
// 기능 : 선택한 두 행만 바꾸고 최초 재시도 입력·비선택 데이터·반복 설정·파일을 보존한다.
it("G65 applies an atomic fixed-ID selection once and preserves every unrelated field", async () => {
  const { store, scope } = setupLedger(); const before = await store.read(scope, signal()); const targets = before.expenses.slice(0, 2).map(({ id, revision }) => ({ id, revision })); const category = before.categories.find(row => row.name === "Advertising")!;
  store.setScenario("write-error"); const input = { targets, personal: false, categoryId: category.id }; await expect(store.bulkExpenses(scope, input, "bulk", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).expenses).toEqual(before.expenses);
  const [saved, replay] = await Promise.all([store.bulkExpenses(scope, { ...input, targets: [before.expenses[2]!], personal: true }, "bulk", signal()), store.bulkExpenses(scope, input, "bulk", signal())]); expect(saved).toEqual(replay); expect(saved.map(row => row.id)).toEqual(targets.map(row => row.id));
  const after = await store.read(scope, signal()); expect(after.expenses[2]).toEqual(before.expenses[2]); for (const row of after.expenses.slice(0, 2)) { const old = before.expenses.find(value => value.id === row.id)!; expect(row).toEqual({ ...old, personal: false, categoryId: category.id, revision: 1 }); }
  const changed = await store.bulkExpenses(scope, { targets: saved, personal: true, categoryId: null }, "second", signal()); expect(changed.every(row => row.personal && !row.billable && row.revision === 2)).toBe(true);
  await store.bulkExpenses(scope, input, "bulk", signal()); expect((await store.read(scope, signal())).expenses.slice(0, 2).every(row => row.revision === 2 && row.personal)).toBe(true);
});
// 기능 : 동시 수정·사라진 대상·잘못된 분류·중복 ID가 있으면 비충돌 행까지 모두 보존한다.
it("G65 rejects the entire stale selection and distinguishes explicit clearing from missing choices", async () => {
  const { store, scope } = setupLedger(); const before = await store.read(scope, signal()); const targets = before.expenses.slice(0, 2).map(({ id, revision }) => ({ id, revision }));
  const changed = await store.bulkExpenses(scope, { targets: [targets[0]!], personal: false, categoryId: null }, "clear", signal()); expect(changed[0]!.categoryId).toBeNull(); const current = (await store.read(scope, signal())).expenses;
  await expect(store.bulkExpenses(scope, { targets, personal: true, categoryId: null }, "stale", signal())).rejects.toThrow("Nothing was updated"); expect((await store.read(scope, signal())).expenses).toEqual(current);
  await expect(store.bulkExpenses(scope, { targets: [{ id: "missing", revision: 0 }, targets[1]!], personal: true, categoryId: null }, "missing", signal())).rejects.toThrow("Nothing was updated");
  await expect(store.bulkExpenses(scope, { targets: [targets[1]!], personal: false, categoryId: "foreign:category" }, "foreign", signal())).rejects.toThrow("workspace");
  await expect(store.bulkExpenses(scope, { targets: [targets[1]!, targets[1]!], personal: true, categoryId: null }, "duplicate", signal())).rejects.toThrow("distinct"); expect((await store.read(scope, signal())).expenses).toEqual(current);
});
// 기능 : 저장 중 취소와 권한/시나리오 변경에서 늦은 일괄 변경을 차단한다.
it("G65 aborts pending bulk writes and rechecks permissions", async () => {
  const { store, scope } = setupLedger(); const before = await store.read(scope, signal()); const input = { targets: before.expenses, personal: true, categoryId: null }; store.setScenario("slow");
  const controller = new AbortController(); const canceled = store.bulkExpenses(scope, input, "cancel", controller.signal); controller.abort(); await expect(canceled).rejects.toMatchObject({ name: "AbortError" });
  const late = store.bulkExpenses(scope, input, "late", signal()); store.setScenario("denied"); await expect(late).rejects.toThrow("unavailable"); store.setScenario("normal"); expect((await store.read(scope, signal())).expenses).toEqual(before.expenses);
});

// 기능 : 원본 미수록 청구/상환 혼합은 명시한 목 시나리오에서 전체 거부하고 청구 가능과 혼동하지 않는다.
it("G65 distinguishes billed or reimbursed restrictions from a merely billable expense", async () => {
  const { store, scope } = setupLedger(); const data = await store.read(scope, signal()); data.expenses[0]!.billable = true; data.expenses[1]!.billingStatus = "billed"; const original = structuredClone(data.expenses); const publish = vi.fn();
  const command = bulkExpenseCommands({ data: () => data, assertScope: () => undefined, wait: async () => undefined, failWrite: () => undefined, publish });
  const input = { targets: data.expenses.slice(0, 2), personal: false, categoryId: null };
  await expect(command.bulkExpenses(scope, input, "mixed", signal())).rejects.toThrow("Billed or reimbursed"); expect(data.expenses).toEqual(original); expect(publish).not.toHaveBeenCalled();
  data.expenses[1]!.billingStatus = "unbilled"; data.expenses[1]!.reimbursed = true; await expect(command.bulkExpenses(scope, input, "reimbursed", signal())).rejects.toThrow("Billed or reimbursed");
  data.expenses[1]!.reimbursed = false; const rows = await command.bulkExpenses(scope, input, "billable", signal()); expect(rows[0]!.billable).toBe(true); expect(publish).toHaveBeenCalledOnce();
});
