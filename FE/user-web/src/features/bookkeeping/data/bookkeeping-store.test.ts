import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createInvoiceStore } from "@/features/invoices";
import { createBookkeepingStore } from "./create-bookkeeping-store";
import { categoryValues, ledgerDay, ledgerView } from "../model/bookkeeping-values";
// 기능 : 실제 기존 도메인과 같은 공급자로 장부 읽기 연결을 준비한다.
export function setupLedger() {
  const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team);
  const invoices = createInvoiceStore(runtime, projects, clients, { now: () => Date.parse("2024-02-06T23:59:59Z") }); const store = createBookkeepingStore(runtime, invoices);
  [clients, team, projects, invoices, store].forEach(value => value.connect()); runtime.setSession("preview-a");
  return { runtime, clients, team, projects, invoices, store, scope: ledgerScope(runtime) };
}
// 기능 : 변경된 실행 문맥의 실제 ID를 읽는다.
export function ledgerScope(runtime: ReturnType<typeof createPreviewRuntime>) { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
// 기능 : 요청마다 독립적인 취소 신호를 제공한다.
export function signal() { return new AbortController().signal; }
const period = { from: "2024-01-01", to: "2024-02-06", currency: "USD" as const };
// 기능 : 이름이 같아도 별도 ID이며 실패 재시도·중복 생성은 최초 입력 한 건만 저장하는지 검증한다.
it("G63 preserves category identity, initial failed intent and independent repeated additions", async () => {
  const { store, scope } = setupLedger(); const before = await store.read(scope, signal()); const input = { name: "Design Resources", color: "#f3322c" };
  for (const name of ["", " ", "x".repeat(201)]) expect(() => categoryValues({ ...input, name })).toThrow(); expect(() => categoryValues({ ...input, color: "" })).toThrow();
  store.setScenario("write-error"); await expect(store.createCategory(scope, input, "first", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).categories).toEqual(before.categories);
  const [row, replay] = await Promise.all([store.createCategory(scope, { ...input, name: "Changed retry" }, "first", signal()), store.createCategory(scope, input, "first", signal())]); expect(row).toEqual(replay); expect(row.name).toBe(input.name); expect(row.locked).toBe(false);
  const second = await store.createCategory(scope, input, "second", signal()); expect(second.id).not.toBe(row.id); const after = await store.read(scope, signal()); expect(after.categories).toHaveLength(before.categories.length + 2); expect(after.expenses).toEqual(before.expenses); expect(after.incomes).toEqual(before.incomes);
  after.categories[0]!.name = "copy"; expect((await store.read(scope, signal())).categories[0]!.name).not.toBe("copy");
});
// 기능 : 개인 비용 옵션은 거래를 바꾸지 않고 같은 기간 합계만 바꾸며 오래된 토글 재실행을 무해하게 처리한다.
it("G63 separates personal preference from records and sums only inclusive dates and the same currency", async () => {
  const { store, scope } = setupLedger(); const original = await store.read(scope, signal()); expect(ledgerView(original, period)).toMatchObject({ expenseMinor: 16500, manualMinor: 10000, paidMinor: 0, profitMinor: -6500 });
  store.setScenario("write-error"); await expect(store.setIncludePersonal(scope, false, "off", signal())).rejects.toThrow(); expect((await store.read(scope, signal())).includePersonal).toBe(true);
  await store.setIncludePersonal(scope, true, "off", signal()); const filtered = await store.read(scope, signal()); expect(filtered.includePersonal).toBe(false); expect(filtered.expenses).toEqual(original.expenses); expect(ledgerView(filtered, period).expenseMinor).toBe(12500);
  await store.setIncludePersonal(scope, true, "on", signal()); await store.setIncludePersonal(scope, false, "off", signal()); expect((await store.read(scope, signal())).includePersonal).toBe(true);
  expect(ledgerView(original, { ...period, from: "2024-02-05", to: "2024-02-05" })).toMatchObject({ expenseMinor: 15500, manualMinor: 0 }); expect(ledgerView(original, { ...period, currency: "EUR" }).expenseMinor).toBe(0);
  for (const day of ["", "2024-02-30", "2023-02-29", "2101-01-01"]) expect(ledgerDay(day)).toBe(false); expect(ledgerDay("2024-02-29")).toBe(true); expect(() => ledgerView(original, { ...period, from: "2024-02-07" })).toThrow();
});
// 기능 : 여러 부분납의 실제 ID를 한 번씩 읽고 누적 Paid나 재조회 횟수를 수입에 중복 반영하지 않는다.
it("G63 projects G62 receipt IDs without mutating invoices, project values or cumulative Paid", async () => {
  const { store, scope, invoices, projects } = setupLedger(); const created = await invoices.create(scope, { ...invoices.initialDraft(scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2" }, "invoice", signal());
  const invoice = await invoices.updateDocument(scope, created.id, created.revision, { ...created, content: { ...created.content, items: [{ id: `${created.id}:item:local`, name: "Work", description: "", quantity: "1", price: "70.04", unit: "item", service: null }] } }, "content", signal());
  const input = { amount: "20.00", method: "cash" as const, day: "2024-02-06", note: "", notify: false, message: "" };
  const first = await invoices.recordPayment(scope, invoice.id, invoice.revision, input, "partial", signal()); const full = await invoices.recordPayment(scope, invoice.id, first.revision, { ...input, amount: "50.04" }, "remaining", signal());
  const before = await invoices.read(scope, signal()); const project = projects.current(scope, invoice.projectId); const data = await store.read(scope, signal()); const again = await store.read(scope, signal());
  const rows = data.incomes.filter(row => row.source === "invoice"); expect(rows).toHaveLength(2); expect(rows.map(row => row.receiptId)).toEqual(full.receipts.map(row => row.id)); expect(rows.every(row => row.id !== row.receiptId && row.id !== row.invoiceId)).toBe(true);
  expect(again).toEqual(data); expect(ledgerView(data, period)).toMatchObject({ paidMinor: 7004, manualMinor: 10000 }); expect((await invoices.read(scope, signal())).documents).toEqual(before.documents); expect(projects.current(scope, invoice.projectId)).toEqual(project);
  expect(ledgerView(data, { ...period, to: "2024-02-05" }).paidMinor).toBe(0);
});
// 기능 : 취소·범위 변경·권한·조회 실패·빈 상태와 Reset 수명을 분리 검증한다.
it("G63 rejects abandoned and unauthorized writes and keeps independent workspace memory", async () => {
  const { store, scope, runtime } = setupLedger(); const input = { name: "Saved", color: "#f3322c" }; const row = await store.createCategory(scope, input, "saved", signal());
  store.setScenario("slow"); const controller = new AbortController(); const cancel = store.createCategory(scope, input, "cancel", controller.signal); controller.abort(); await expect(cancel).rejects.toMatchObject({ name: "AbortError" });
  const late = store.createCategory(scope, input, "late", signal()); runtime.setWorkspace("studio-a-two"); await expect(late).rejects.toMatchObject({ name: "AbortError" }); expect((await store.read(ledgerScope(runtime), signal())).categories.some(value => value.id === row.id)).toBe(false);
  runtime.setWorkspace("studio-a"); expect((await store.read(ledgerScope(runtime), signal())).categories.some(value => value.id === row.id)).toBe(true);
  const owner = runtime.getSnapshot().session!; runtime.openSession({ ...owner, role: "member", memberships: { "studio-a": { role: "member" } } }); await expect(store.createCategory(ledgerScope(runtime), input, "member", signal())).rejects.toThrow("owner");
  store.setScenario("read-error"); await expect(store.read(ledgerScope(runtime), signal())).rejects.toMatchObject({ kind: "read" }); expect((await store.read(ledgerScope(runtime), signal())).expenses).toHaveLength(3);
  store.setScenario("empty"); expect((await store.read(ledgerScope(runtime), signal())).expenses).toHaveLength(0); store.setScenario("denied"); await expect(store.read(ledgerScope(runtime), signal())).rejects.toMatchObject({ kind: "denied" });
  runtime.reset(); runtime.setSession("preview-a"); expect((await store.read(ledgerScope(runtime), signal())).categories.some(value => value.id === row.id)).toBe(false);
});
