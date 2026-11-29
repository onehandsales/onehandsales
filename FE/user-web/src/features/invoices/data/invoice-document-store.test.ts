import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createInvoiceStore } from "./create-invoice-store";
import { invoiceDay } from "../model/invoice-document";
// 기능 : 고정 시계와 기존 고객·프로젝트 원본을 사용하는 실제 목 저장소를 준비한다.
function setup() { const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const store = createInvoiceStore(runtime, projects, clients, { now: () => Date.parse("2024-02-07T23:59:00Z") }); [clients, team, projects, store].forEach(value => value.connect()); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; return { store, runtime, projects, scope, draft: { ...store.initialDraft(scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2" } }; }
// 기능 : 테스트마다 독립 취소 신호를 제공한다.
function signal() { return new AbortController().signal; }
// 기능 : 생성·표본 전환·후속 기본값 변경에서 독립 문서 ID와 최초 복사값을 확인한다.
it("G57 creates one draft per intent and keeps it across captured sample switches", async () => {
  const { store, scope, draft, projects } = setup(); const before = await store.read(scope, signal()); const projectBefore = projects.current(scope, draft.projectId);
  const [row, duplicate] = await Promise.all([store.create(scope, { ...draft, kind: "subscription", end: "date", until: "2024-03-21" }, "first", signal()), store.create(scope, draft, "first", signal())]);
  expect(duplicate.id).toBe(row.id); expect(row).toMatchObject({ status: "Drafted", totalMinor: 0, paidMinor: 0, issued: "2024-02-07", due: "2024-03-08", repeat: { interval: 2, unit: "weeks", until: "2024-03-21" } });
  expect((await store.read(scope, signal())).invoices.map(item => item.id)).toContain(row.id);
  store.setSample("later"); expect((await store.read(scope, signal())).invoices).toHaveLength(4);
  await store.saveDefaults(scope, { ...before.defaults, values: { ...before.defaults.values, taxRate: "5", note: "New defaults" } }, "defaults", signal());
  const another = await store.create(scope, { ...draft, kind: "recurring" }, "second", signal()); expect(another.id).not.toBe(row.id); expect(another.defaults.taxRate).toBe(5); expect((await store.read(scope, signal())).documents[0]!.defaults.taxRate).toBe(0);
  expect(projects.current(scope, draft.projectId)).toEqual(projectBefore); expect((await store.read(scope, signal())).invoices.filter(item => !item.id.includes("created"))).toHaveLength(3);
});
// 기능 : 실패 후 기본값 변경·중복 재시도·이탈이 문서를 중복 생성하거나 입력을 바꾸지 않는지 검증한다.
it("G57 pins failed intent inputs, aborts late creation and rejects invalid relationships", async () => {
  const { store, scope, draft, runtime } = setup(); store.setScenario("write-error"); await expect(store.create(scope, draft, "retry", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).documents).toHaveLength(0);
  const settings = (await store.read(scope, signal())).defaults; await store.saveDefaults(scope, { ...settings, values: { ...settings.values, taxRate: "20" } }, "new", signal());
  const row = await store.create(scope, { ...draft, kind: "subscription" }, "retry", signal()); expect(row.kind).toBe("single"); expect(row.defaults.taxRate).toBe(0);
  await expect(store.create(scope, { ...draft, clientId: "studio-a:client-sample" }, "mismatch", signal())).rejects.toThrow("belonging");
  store.setScenario("slow"); const controller = new AbortController(); const cancelled = store.create(scope, draft, "cancel", controller.signal); controller.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
  const stale = store.create(scope, draft, "stale", signal()); runtime.setWorkspace("studio-a-two"); await expect(stale).rejects.toMatchObject({ name: "AbortError" }); runtime.setWorkspace("studio-a"); const current = { ...scope, revision: runtime.getSnapshot().revision }; expect((await store.read(current, signal())).documents).toHaveLength(1);
});
// 기능 : 실제 날짜·종료 조건·명시적 문서 저장·원본 기본값 보존을 검사한다.
it("G57 separates dates and document edits from copied defaults and rejects stale saves", async () => {
  const { store, scope, draft } = setup(); expect(() => invoiceDay("2024-02-30")).toThrow(); expect(() => invoiceDay("2023-02-29")).toThrow(); expect(invoiceDay("2024-02-29")).toBeTruthy();
  for (const patch of [{ due: "" }, { due: "2024-02-06" }, { kind: "subscription" as const, end: "date" as const, until: "2024-02-06" }, { kind: "recurring" as const, interval: "0" }]) await expect(store.create(scope, { ...draft, ...patch }, crypto.randomUUID(), signal())).rejects.toThrow();
  const row = await store.create(scope, draft, "valid", signal()); const input = { issued: row.issued, due: "2024-02-29", note: "Note\nZero is not blank", taxId: "LOCAL-1" };
  const [saved, replay] = await Promise.all([store.updateDocument(scope, row.id, 0, input, "edit", signal()), store.updateDocument(scope, row.id, 0, input, "edit", signal())]); expect(saved).toEqual(replay); expect(saved.revision).toBe(1); expect(store.documentDefaults(scope).note).toBe("");
  await expect(store.updateDocument(scope, row.id, 0, input, "stale", signal())).rejects.toThrow("changed");
});
