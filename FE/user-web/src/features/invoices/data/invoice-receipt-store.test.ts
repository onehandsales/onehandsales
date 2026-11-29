import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createInvoiceStore } from "./create-invoice-store";
import { createInvoicePaymentStore } from "./create-invoice-payment-store";
import { newInvoiceItem } from "../model/invoice-content";
import { validateReceipt } from "../model/invoice-receipt";
// 기능 : 기존 고객/프로젝트와 독립 카드 설정을 사용하는 입금 대상 문서를 만든다.
async function setup(kind: "single" | "recurring" | "subscription" = "single") {
  const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const now = () => Date.parse("2024-02-07T23:59:59Z"); const payments = createInvoicePaymentStore(runtime, now); const store = createInvoiceStore(runtime, projects, clients, { payments, now }); [clients, team, projects, payments, store].forEach(value => value.connect()); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  const draft = { ...store.initialDraft(scope), kind, clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2" }; const empty = await store.create(scope, draft, "create", signal()); const row = await store.updateDocument(scope, empty.id, 0, { ...empty, content: { ...empty.content, items: [{ ...newInvoiceItem(empty.id), name: "Work", price: "70.04" }] } }, "save", signal());
  const input = { amount: "20.00", method: "cash" as const, day: "2024-02-07", note: "Internal note", notify: true, message: "Thanks\n감사합니다" }; return { store, runtime, projects, clients, payments, scope, row, input, draft, now };
}
// 기능 : 독립 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
// 기능 : 원본 금액을 유지하면서 부분납·완납을 별도 ID로 저장하고 중복 요청은 한 번만 합산한다.
it("G62 records partial and full payments once without changing delivery or source values", async () => {
  const { store, scope, row, input, projects, payments } = await setup("recurring"); const before = projects.current(scope, row.projectId);
  const [partial, replay] = await Promise.all([store.recordPayment(scope, row.id, row.revision, input, "partial", signal()), store.recordPayment(scope, row.id, row.revision, input, "partial", signal())]); expect(partial).toEqual(replay); expect(partial).toMatchObject({ status: "Drafted", totalMinor: 7004, paidMinor: 2000 }); expect(partial.receipts).toHaveLength(1); expect(partial.receipts[0]!.id).not.toBe(row.id); expect(partial.deliveries).toHaveLength(0);
  const full = await store.recordPayment(scope, row.id, partial.revision, { ...input, amount: "50.04", notify: false }, "full", signal()); expect(full.status).toBe("Paid"); expect(full.paidMinor).toBe(7004); expect(full.receipts).toHaveLength(2); expect(full.receipts[0]!.id).not.toBe(full.receipts[1]!.id); expect(full.receipts[1]!.message).toBe(""); expect(full.content).toEqual(row.content); expect(projects.current(scope, row.projectId)).toEqual(before); expect(await payments.read(scope, signal())).toBeNull();
  await expect(store.recordPayment(scope, row.id, full.revision, input, "extra", signal())).rejects.toThrow("no outstanding"); await expect(store.updateDocument(scope, row.id, full.revision, row, "edit-paid", signal())).rejects.toThrow("Only unpaid drafts");
  full.receipts[0]!.note = "Changed copy"; const read = await store.read(scope, signal()); expect(read.documents[0]!.receipts[0]!.note).toBe("Internal note"); expect(read.invoices.find(value => value.id === row.id)).toMatchObject({ status: "Paid", paidMinor: 7004, totalMinor: 7004 });
});
// 기능 : 금액 공란/0/초과/정밀도·잘못된 날짜/미래 날짜와 실패 재시도의 첫 입력을 검증한다.
it("G62 rejects invalid amounts and dates and pins failed payment intent", async () => {
  const { store, scope, row, input, now } = await setup();
  for (const amount of ["", " ", "0", "-1", "1.001", "1e2", "70.05", "9999999999999999999999"]) expect(() => validateReceipt(row, { ...input, amount }, now())).toThrow();
  for (const day of ["", "2024-02-30", "2023-02-29", "2024-02-08"]) expect(() => validateReceipt(row, { ...input, day }, now())).toThrow(); expect(validateReceipt(row, { ...input, amount: "0.01", day: "2024-02-06" }, now())).toBe(1);
  store.setScenario("write-error"); await expect(store.recordPayment(scope, row.id, row.revision, input, "retry", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).documents[0]!.paidMinor).toBe(0);
  const saved = await store.recordPayment(scope, row.id, row.revision, { ...input, amount: "70.04", note: "Different" }, "retry", signal()); expect(saved.paidMinor).toBe(2000); expect(saved.receipts[0]!.note).toBe("Internal note");
  await expect(store.recordPayment(scope, row.id, row.revision, input, "stale", signal())).rejects.toThrow("changed");
});
// 기능 : 구독 카드 차단을 일반 문서로 확대하지 않고 On 이후 미확인 구독 경로도 성공 처리하지 않는다.
it("G62 separates subscription blocking from card-independent manual payment", async () => {
  const { store, scope, row, input, payments } = await setup("subscription"); await expect(store.recordPayment(scope, row.id, row.revision, input, "blocked", signal())).rejects.toThrow("credit card");
  await payments.begin(scope, "connect", "stripe-demo-a", signal()); await payments.verify(scope, "connect", "bonsai", "123456", signal()); await payments.verify(scope, "connect", "stripe", "654321", signal()); const connected = await payments.complete(scope, "connect", signal());
  await expect(store.recordPayment(scope, row.id, row.revision, input, "on", signal())).rejects.toThrow("not supported"); await payments.toggle(scope, connected.id, connected.revision, false, "off", signal()); await expect(store.recordPayment(scope, row.id, row.revision, input, "off", signal())).rejects.toThrow("credit card"); expect((await store.read(scope, signal())).documents[0]!.receipts).toHaveLength(0);
  const general = await setup(); const saved = await general.store.recordPayment(general.scope, general.row.id, general.row.revision, general.input, "normal", signal()); expect(saved.paidMinor).toBe(2000);
});
// 기능 : 예약 취소를 요구하고 입금이 자동 Sent/메일/예약 취소를 만들지 않는지 검사한다.
it("G62 keeps scheduled delivery separate and preserves Sent after a partial payment", async () => {
  const { store, scope, row, input, clients } = await setup(); const future = await store.updateDocument(scope, row.id, row.revision, { ...row, issued: "2024-02-08" }, "future", signal()); const client = (await clients.read(scope, signal())).clients.find(value => value.id === row.clientId)!; const delivery = { mode: "schedule" as const, contactIds: [client.defaultContactId], subject: "Invoice", message: "", attachmentIds: [] };
  const scheduled = await store.deliver(scope, row.id, future.revision, delivery, "schedule", signal()); await expect(store.recordPayment(scope, row.id, scheduled.revision, input, "scheduled", signal())).rejects.toThrow("Disable auto-sending"); const cancelled = await store.cancelSchedule(scope, row.id, scheduled.deliveries[0]!.id, "cancel", signal()); const sent = await store.deliver(scope, row.id, cancelled.revision, { ...delivery, mode: "send" }, "send", signal()); const partial = await store.recordPayment(scope, row.id, sent.revision, input, "partial", signal()); expect(partial.status).toBe("Sent"); expect(partial.deliveries).toEqual(sent.deliveries); expect(partial.totalMinor - partial.paidMinor).toBe(5004);
});
// 기능 : 이탈·문맥 교체·쓰기 권한 변경은 늦은 입금 합산을 차단한다.
it("G62 rejects abandoned, foreign-scope and unauthorized payment requests", async () => {
  const { store, scope, row, input, runtime } = await setup(); store.setScenario("slow"); const controller = new AbortController(); const aborted = store.recordPayment(scope, row.id, row.revision, input, "aborted", controller.signal); controller.abort(); await expect(aborted).rejects.toMatchObject({ name: "AbortError" }); const pending = store.recordPayment(scope, row.id, row.revision, input, "scope", signal()); runtime.setWorkspace("studio-a-two"); await expect(pending).rejects.toMatchObject({ name: "AbortError" }); runtime.setWorkspace("studio-a"); let state = runtime.getSnapshot(); const current = { ...scope, revision: state.revision }; expect((await store.read(current, signal())).documents[0]!.paidMinor).toBe(0);
  runtime.setSession("preview-b"); state = runtime.getSnapshot(); const member = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; await expect(store.recordPayment(member, row.id, row.revision, input, "member", signal())).rejects.toThrow();
});
