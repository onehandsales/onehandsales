import { expect, it } from "vitest";
import { setupLedger, ledgerScope, signal } from "@/test/bookkeeping";
import { emptyExpenseFilters } from "../model/expense-filters";
import { ledgerOverview } from "../model/ledger-overview";
import { createInvoicePaymentStore } from "@/features/invoices";
import { createSchedulingStore } from "@/features/scheduling";
import { createTaskStore } from "@/features/tasks";
import { createTimeStore } from "@/features/time-tracking";

// 기능 : 소개 조회는 시도를 만들지 않고 Continue·재시도·추가 진입의 ID를 구분한다.
it("G70 separates introduction, failed retry, duplicate requests and intentional new attempts", async () => {
  const { store, scope } = setupLedger();
  expect(await store.readBankStatus(scope, signal())).toMatchObject({ connected: false, connectionId: null, accountIds: [], lastAttempt: null });
  store.setScenario("write-error"); const failed = await store.continueBank(scope, "first", signal()); expect(failed.phase).toBe("failed");
  const [retry, duplicate] = await Promise.all([store.continueBank(scope, "first", signal()), store.continueBank(scope, "first", signal())]);
  expect(retry).toEqual(duplicate); expect(retry.id).toBe(failed.id); expect(retry.phase).toBe("unsupported");
  expect((await store.readBankStatus(scope, signal())).lastAttempt).toEqual(retry);
  const second = await store.continueBank(scope, "second", signal()); expect(second.id).not.toBe(retry.id);
  await store.continueBank(scope, "first", signal()); const status = await store.readBankStatus(scope, signal()); expect(status.lastAttempt?.id).toBe(second.id);
  status.lastAttempt!.phase = "failed"; expect((await store.readBankStatus(scope, signal())).lastAttempt?.phase).toBe("unsupported");
});
// 기능 : 취소·문맥 변경·시나리오 변경 후 늦은 시도가 연결 상태나 새 사용자를 덮어쓰지 않는지 확인한다.
it("G70 abandons pending attempts across cancellation, workspace, actor and scenario changes", async () => {
  const { store, scope, runtime } = setupLedger(); store.setScenario("slow");
  const controller = new AbortController(); const pending = store.continueBank(scope, "cancel", controller.signal); store.cancelBank(scope, "cancel"); controller.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  store.setScenario("normal"); expect((await store.readBankStatus(scope, signal())).lastAttempt?.phase).toBe("cancelled");
  expect((await store.continueBank(scope, "cancel", signal())).phase).toBe("cancelled");
  store.setScenario("slow"); const late = store.continueBank(scope, "late", signal()); runtime.setWorkspace("studio-a-two"); await expect(late).rejects.toMatchObject({ name: "AbortError" });
  expect((await store.readBankStatus(ledgerScope(runtime), signal())).lastAttempt).toBeNull();
  runtime.setWorkspace("studio-a"); const resumed = ledgerScope(runtime); expect((await store.readBankStatus(resumed, signal())).lastAttempt?.phase).toBe("cancelled");
  store.setScenario("slow"); const replaced = store.continueBank(resumed, "scenario", signal()); store.setScenario("normal"); await expect(replaced).rejects.toMatchObject({ name: "AbortError" });
  runtime.setSession("preview-b"); expect((await store.readBankStatus(ledgerScope(runtime), signal())).lastAttempt).toBeNull();
  runtime.reset(); runtime.setSession("preview-a"); expect((await store.readBankStatus(ledgerScope(runtime), signal())).lastAttempt).toBeNull();
});
// 기능 : 빈 장부·연결 조회 오류·멤버 읽기·권한 차단을 금융 연결 완료와 분리한다.
it("G70 permits owner preview with no transactions and separates read errors from member permissions", async () => {
  const { store, scope, runtime } = setupLedger(); store.setScenario("empty");
  expect((await store.continueBank(scope, "empty", signal())).phase).toBe("unsupported"); expect((await store.read(scope, signal())).expenses).toEqual([]);
  store.setScenario("read-error"); await expect(store.readBankStatus(scope, signal())).rejects.toThrow("bank connection status"); expect((await store.readBankStatus(scope, signal())).connected).toBe(false);
  const owner = runtime.getSnapshot().session!; runtime.openSession({ ...owner, role: "member", memberships: { "studio-a": { role: "member" } } }); const member = ledgerScope(runtime);
  expect((await store.readBankStatus(member, signal())).connected).toBe(false); await expect(store.continueBank(member, "member", signal())).rejects.toThrow("owner");
  store.setScenario("denied"); await expect(store.readBankStatus(member, signal())).rejects.toMatchObject({ kind: "denied" });
});
// 기능 : 은행 시도 전후의 입금 투영·수기 수입·CSV snapshot·집계·기존 고객과 프로젝트를 대조한다.
it("G70 preserves receipt projections, ledger totals and prepared exports without financial side effects", async () => {
  const { store, scope, invoices, clients, projects } = setupLedger();
  const created = await invoices.create(scope, { ...invoices.initialDraft(scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2" }, "invoice", signal());
  const invoice = await invoices.updateDocument(scope, created.id, created.revision, { ...created, content: { ...created.content, items: [{ id: `${created.id}:item:local`, name: "Work", description: "", quantity: "1", price: "70.04", unit: "item", service: null }] } }, "content", signal());
  const input = { amount: "20", method: "cash" as const, day: "2024-02-06", note: "", notify: false, message: "" };
  const partial = await invoices.recordPayment(scope, invoice.id, invoice.revision, input, "partial", signal()); await invoices.recordPayment(scope, invoice.id, partial.revision, { ...input, amount: "50.04" }, "full", signal());
  const before = await store.read(scope, signal()), invoicesBefore = await invoices.read(scope, signal()), clientsBefore = await clients.read(scope, signal()), projectsBefore = await projects.read(scope, signal());
  const prepared = await store.prepareExpenseExport(scope, emptyExpenseFilters, "csv", signal());
  store.setScenario("write-error"); await store.continueBank(scope, "bank", signal()); await store.continueBank(scope, "bank", signal()); store.setScenario("normal");
  const after = await store.read(scope, signal()); expect(after).toEqual(before); expect(await store.read(scope, signal())).toEqual(before);
  expect(ledgerOverview(after, { from: "2024-01-01", to: "2024-02-06", currency: "USD" })).toMatchObject({ paidMinor: 7004, manualMinor: 10000, expenseMinor: 16500, profitMinor: 504 });
  expect(await store.readExpenseExport(scope, "csv", signal())).toEqual(prepared);
  expect(await invoices.read(scope, signal())).toEqual(invoicesBefore); expect(await clients.read(scope, signal())).toEqual(clientsBefore); expect(await projects.read(scope, signal())).toEqual(projectsBefore);
});
// 기능 : 은행 시도가 기존 Stripe 카드 Off·캘린더 연결·시간 기록 및 실행 타이머를 변경하지 않는지 확인한다.
it("G70 leaves connected Stripe, calendar and active task timer independent", async () => {
  const { runtime, store, scope, projects, team } = setupLedger();
  const payments = createInvoicePaymentStore(runtime), scheduling = createSchedulingStore(runtime), tasks = createTaskStore(runtime, projects, team);
  let clock = 1000; const time = createTimeStore(runtime, projects, tasks, team, () => clock);
  payments.connect(); scheduling.connect(); tasks.connect(); time.connect();
  await payments.begin(scope, "stripe", "stripe-demo-a", signal()); await payments.verify(scope, "stripe", "bonsai", "123456", signal()); await payments.verify(scope, "stripe", "stripe", "654321", signal()); const linked = await payments.complete(scope, "stripe", signal());
  const off = await payments.toggle(scope, linked.id, linked.revision, false, "off", signal());
  await scheduling.linkCalendar(scope, { provider: "google", accountId: "sample-primary", consent: true }, "calendar", signal()); const calendar = await scheduling.read(scope, signal());
  time.start(scope, "studio-a:task-initial-chat-2"); clock += 7000; await time.done(scope, time.getSnapshot().timer!.id, signal()); time.start(scope, "studio-a:task-initial-chat-2");
  const running = time.getSnapshot(), records = await time.read(scope, signal()); expect(records.entries.some(row => row.seconds === 3600)).toBe(true); expect(records.entries.some(row => row.seconds === 7)).toBe(true);
  await store.continueBank(scope, "bank", signal());
  expect(await payments.read(scope, signal())).toEqual(off); expect(await scheduling.read(scope, signal())).toEqual(calendar); expect(time.getSnapshot()).toEqual(running); expect(await time.read(scope, signal())).toEqual(records);
});
