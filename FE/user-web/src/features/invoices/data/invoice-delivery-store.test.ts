import { expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createInvoiceStore } from "./create-invoice-store";
import { newInvoiceItem } from "../model/invoice-content";
import { invoiceScheduleTime } from "../model/invoice-delivery";
// 기능 : 기존 관계 ID와 주입 시계로 저장된 양수 청구서를 준비한다.
async function setup(kind: "single" | "recurring" | "subscription" = "single") {
  const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const store = createInvoiceStore(runtime, projects, clients, { now: () => Date.parse("2024-02-07T23:59:59Z") });
  [clients, team, projects, store].forEach(value => value.connect()); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  const draft = { ...store.initialDraft(scope), kind, clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2", issued: "2024-02-08", due: "2024-03-08" };
  const empty = await store.create(scope, draft, "create", signal()); const row = await store.updateDocument(scope, empty.id, empty.revision, { ...empty, content: { ...empty.content, items: [{ ...newInvoiceItem(empty.id), name: "Work", price: "50" }] } }, "save", signal());
  const selected = await store.choices(scope, signal()); const contactId = selected.clients.clients.find(value => value.id === row.clientId)!.defaultContactId;
  const input = { mode: "schedule" as const, contactIds: [contactId], subject: "Invoice", message: "Hello\n안녕하세요", attachmentIds: [] };
  return { store, runtime, projects, clients, scope, row, draft, input };
}
// 기능 : 독립 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
// 기능 : 예약 취소 실패의 같은 의도에 다른 문서 ID를 전달해도 최초 대상을 유지하는지 확인한다.
it("G61 pins the first cancellation target across a failed retry", async () => {
  const { store, scope, row, draft, input } = await setup(); const first = await store.deliver(scope, row.id, row.revision, input, "first", signal());
  const blank = await store.create(scope, draft, "other", signal()); const other = await store.updateDocument(scope, blank.id, 0, { ...blank, content: { ...blank.content, items: [{ ...newInvoiceItem(blank.id), name: "Other", price: "10" }] } }, "other-save", signal()); const second = await store.deliver(scope, other.id, other.revision, input, "second", signal());
  store.setScenario("write-error"); await expect(store.cancelSchedule(scope, first.id, first.deliveries[0]!.id, "retry-cancel", signal())).rejects.toThrow("preserved");
  const retry = await store.cancelSchedule(scope, second.id, second.deliveries[0]!.id, "retry-cancel", signal()); expect(retry.id).toBe(first.id); expect(retry.status).toBe("Drafted"); expect((await store.read(scope, signal())).documents.find(value => value.id === second.id)!.status).toBe("Scheduled");
});
// 기능 : 예약·취소·발송·의도적 재발송을 분리하고 최초 요청의 중복만 제거한다.
it("G61 preserves schedule IDs, cancellation history and independent intentional deliveries", async () => {
  const { store, scope, row, input, projects } = await setup("recurring"); const source = projects.current(scope, row.projectId);
  const [saved, duplicate] = await Promise.all([store.deliver(scope, row.id, row.revision, input, "schedule", signal()), store.deliver(scope, row.id, row.revision, input, "schedule", signal())]); expect(saved).toEqual(duplicate); expect(saved.status).toBe("Scheduled"); expect(saved.deliveries).toHaveLength(1); expect(saved.deliveries[0]!.scheduledAt).toBe(Date.parse("2024-02-08T00:00:00Z"));
  await expect(store.updateDocument(scope, row.id, saved.revision, row, "locked", signal())).rejects.toThrow("Only unpaid drafts");
  const deliveryId = saved.deliveries[0]!.id; const cancelled = await store.cancelSchedule(scope, row.id, deliveryId, "cancel", signal()); expect(cancelled.status).toBe("Drafted"); expect(cancelled.deliveries[0]!.cancelledAt).not.toBeNull(); expect(cancelled.content).toEqual(row.content);
  const sent = await store.deliver(scope, row.id, cancelled.revision, { ...input, mode: "send" }, "send", signal()); const resent = await store.deliver(scope, row.id, sent.revision, { ...input, mode: "send" }, "resend", signal()); expect(resent.deliveries).toHaveLength(3); expect(new Set(resent.deliveries.map(value => value.id)).size).toBe(3); expect(resent.status).toBe("Sent"); expect(resent.paidMinor).toBe(0); expect(resent.totalMinor).toBe(5000); expect(projects.current(scope, row.projectId)).toEqual(source);
  const read = await store.read(scope, signal()); expect(read.invoices.find(value => value.id === row.id)?.status).toBe("Sent"); expect(read.documents[0]!.deliveries).toEqual(resent.deliveries);
});
// 기능 : 실패 후 대상·메시지 고정, 날짜 경계, 잘못된 연락처와 구독 카드 차단을 검증한다.
it("G61 pins failed inputs and validates UTC issue day, recipient relation and subscription cards", async () => {
  const { store, scope, row, input } = await setup(); store.setScenario("write-error"); await expect(store.deliver(scope, row.id, row.revision, input, "retry", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).documents[0]!.deliveries).toHaveLength(0);
  const saved = await store.deliver(scope, row.id, row.revision, { ...input, subject: "Changed", contactIds: ["bad"] }, "retry", signal()); expect(saved.deliveries[0]!.subject).toBe("Invoice"); expect(saved.deliveries[0]!.contactIds).toEqual(input.contactIds);
  for (const day of ["2024-02-06", "2024-02-07", "2024-02-30", ""]) expect(() => invoiceScheduleTime(day, Date.parse("2024-02-07T00:00:00Z"))).toThrow(); expect(invoiceScheduleTime("2024-02-08", Date.parse("2024-02-07T23:59:59Z"))).toBe(Date.parse("2024-02-08T00:00:00Z"));
  const next = await setup(); await expect(next.store.deliver(next.scope, next.row.id, next.row.revision, { ...next.input, contactIds: ["studio-a-two:contact-doe"] }, "foreign", signal())).rejects.toThrow("belonging");
  const sub = await setup("subscription"); await expect(sub.store.deliver(sub.scope, sub.row.id, sub.row.revision, { ...sub.input, mode: "send" }, "send", signal())).rejects.toThrow("credit card");
});
// 기능 : 지연 저장 중 이탈·작업공간·시나리오 교체를 실제 저장소에서 거부한다.
it("G61 drops cancelled and late delivery results", async () => {
  const { store, scope, row, input, runtime, clients } = await setup(); store.setScenario("slow"); const controller = new AbortController(); const pending = store.deliver(scope, row.id, row.revision, input, "abort", controller.signal); controller.abort(); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  const stale = store.deliver(scope, row.id, row.revision, input, "stale", signal()); runtime.setWorkspace("studio-a-two"); await expect(stale).rejects.toMatchObject({ name: "AbortError" }); runtime.setWorkspace("studio-a"); const current = { ...scope, revision: runtime.getSnapshot().revision }; expect((await store.read(current, signal())).documents[0]!.deliveries).toHaveLength(0);
  const original = await clients.read(current, signal()); let enter!: () => void; let release!: () => void; const entered = new Promise<void>(resolve => { enter = resolve; }); const held = new Promise<void>(resolve => { release = resolve; }); const spy = vi.spyOn(clients, "read").mockImplementation(async () => { enter(); await held; return original; });
  const late = store.deliver(current, row.id, row.revision, input, "scenario", signal()); await entered; store.setScenario("empty"); release(); await expect(late).rejects.toMatchObject({ name: "AbortError" }); spy.mockRestore(); expect((await store.read(current, signal())).documents[0]!.deliveries).toHaveLength(0);
});
// 기능 : 다른 초안의 같은 시간은 예약/발송에서만 차단하고 예약 취소 후 해제한다.
it("G61 reserves imported time IDs without rewriting source time or amounts", async () => {
  const { store, scope, row, draft, input, projects } = await setup(); const before = projects.current(scope, row.projectId); const entries = await store.timeOptions(scope, row.id, signal());
  const selection = { from: "2024-02-06", to: "2024-02-06", ids: entries.map(value => value.id), previous: [] };
  const imported = await store.prepareTime(scope, row.id, selection, "time-a", signal()); const a = await store.updateDocument(scope, row.id, row.revision, { ...row, content: { ...row.content, items: imported } }, "time-save", signal());
  const empty = await store.create(scope, draft, "second", signal()); const items = await store.prepareTime(scope, empty.id, selection, "time-b", signal()); const b = await store.updateDocument(scope, empty.id, 0, { ...empty, content: { ...empty.content, items } }, "time-save-b", signal());
  const scheduled = await store.deliver(scope, a.id, a.revision, input, "a", signal()); await expect(store.deliver(scope, b.id, b.revision, input, "b", signal())).rejects.toThrow("another invoice"); await store.cancelSchedule(scope, a.id, scheduled.deliveries[0]!.id, "cancel", signal()); const sent = await store.deliver(scope, b.id, b.revision, { ...input, mode: "send" }, "send-b", signal()); expect(sent.totalMinor).toBe(2004); expect(projects.current(scope, row.projectId)).toEqual(before); expect(sent.deliveries[0]!.snapshot.content.items[0]!.time!.reduce((sum, value) => sum + value.seconds, 0)).toBe(3607);
});
