import { expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createTaskStore } from "@/features/tasks";
import { createTimeStore } from "@/features/time-tracking";
import { createInvoiceStore } from "./create-invoice-store";
import { newInvoiceItem } from "../model/invoice-content";
// 기능 : 실제 시간·작업·프로젝트 목과 고정 시계를 연결해 원본 보존을 검증한다.
async function setup() { const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const tasks = createTaskStore(runtime, projects, team); const time = createTimeStore(runtime, projects, tasks, team, () => 1000); const store = createInvoiceStore(runtime, projects, clients); [clients, team, projects, tasks, time, store].forEach(value => value.connect()); team.connectProjects(projects); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; const draft = { ...store.initialDraft(scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2" }; const row = await store.create(scope, draft, "create", signal()); return { runtime, projects, time, store, scope, row, draft }; }
// 기능 : 독립 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
// 기능 : 7초·1시간 원본과 시간표 수량/금액을 분리하고 타이머·청구 상태를 보존한다.
it("G59 imports 3607 raw seconds as 1.002 display and 2004 cents without mutating source or timer", async () => {
  const { store, scope, row, time, projects, draft } = await setup(); const before = projects.current(scope, row.projectId); time.start(scope, "studio-a:task-initial-chat-2"); const timer = time.getSnapshot().timer;
  const entries = await store.timeOptions(scope, row.id, signal()); expect(entries.map(entry => [entry.id, entry.seconds, entry.amountMinor])).toEqual([["studio-a:project-time-1",7,4],["studio-a:project-time-2",3600,2000]]);
  const input = { from: "2024-02-06", to: "2024-02-06", ids: entries.map(entry => entry.id), previous: [] }; const [items, duplicate] = await Promise.all([store.prepareTime(scope, row.id, input, "time", signal()), store.prepareTime(scope, row.id, input, "time", signal())]); expect(items).toEqual(duplicate); expect(items[0]).toMatchObject({ quantity: "1.002", price: "20.00", unit: "hour" });
  const manual = { ...newInvoiceItem(row.id), name: "Flyer", price: "50" }; const content = { ...row.content, items: [manual, ...items] }; expect((await store.read(scope, signal())).documents[0]!.content.items).toHaveLength(0);
  const saved = await store.updateDocument(scope, row.id, 0, { ...row, content }, "save", signal()); expect(saved.totalMinor).toBe(7004); expect(saved.paidMinor).toBe(0); expect(saved.status).toBe("Drafted"); expect(projects.current(scope, row.projectId)).toEqual(before); expect(time.getSnapshot().timer).toEqual(timer);
  await expect(store.updateDocument(scope, row.id, 1, { ...saved, content: { ...content, items: [...items, { ...items[0]!, id: newInvoiceItem(row.id).id }] } }, "duplicate", signal())).rejects.toThrow("only be included once");
  const taxed = await store.updateDocument(scope, row.id, 1, { ...saved, content: { ...content, tax: "10" } }, "tax", signal()); expect(taxed.totalMinor).toBe(7704);
  const another = await store.create(scope, draft, "another", signal()); const otherItems = await store.prepareTime(scope, another.id, input, "time", signal()); expect(otherItems[0]!.id).not.toBe(items[0]!.id);
  const removed = await store.updateDocument(scope, row.id, 2, { ...taxed, content: { ...taxed.content, items: [manual] } }, "remove", signal()); expect(removed.totalMinor).toBe(5500); expect(projects.current(scope, row.projectId)).toEqual(before);
});
// 기능 : 실패 의도 snapshot 고정·기간/권한/원본 조회 오류·취소·중복 ID를 검사한다.
it("G59 pins failed snapshots, rejects bad ranges and preserves old imports after source changes", async () => {
  const { store, scope, row, projects, runtime } = await setup(); const entries = await store.timeOptions(scope, row.id, signal()); const input = { from: "2024-02-06", to: "2024-02-06", ids: entries.map(entry => entry.id), previous: [] }; store.setScenario("write-error"); await expect(store.prepareTime(scope, row.id, input, "retry", signal())).rejects.toThrow("preserved");
  const projectRows = await projects.read(scope, signal()); const changed = projectRows.map(project => ({ ...project, timeEntries: [] })); const spy = vi.spyOn(projects, "read").mockResolvedValue(changed);
  const items = await store.prepareTime(scope, row.id, { ...input, ids: [] }, "retry", signal()); expect(items[0]!.time!.reduce((sum, entry) => sum + entry.seconds, 0)).toBe(3607);
  const saved = await store.updateDocument(scope, row.id, 0, { ...row, content: { ...row.content, items } }, "save", signal()); expect(saved.totalMinor).toBe(2004); expect((await store.timeOptions(scope, row.id, signal()))).toHaveLength(0);
  const edited = await store.prepareTime(scope, row.id, { ...input, previous: items, ids: [entries[0]!.id] }, "edit", signal()); expect(edited[0]!.time![0]!.seconds).toBe(7); spy.mockRestore();
  await expect(store.prepareTime(scope, row.id, { ...input, from: "2024-02-30" }, "date", signal())).rejects.toThrow(); await expect(store.prepareTime(scope, row.id, { ...input, from: "2024-02-07" }, "reverse", signal())).rejects.toThrow(); await expect(store.prepareTime(scope, row.id, { ...input, ids: ["studio-a-two:project-time-1"] }, "other", signal())).rejects.toThrow("no longer available");
  const invalid = { ...items[0]!, quantity: "1.0020" }; await expect(store.updateDocument(scope, row.id, 1, { ...saved, content: { ...saved.content, items: [invalid] } }, "alter", signal())).rejects.toThrow("Edit Timesheet");
  projects.setScenario("read-error"); await expect(store.timeOptions(scope, row.id, signal())).rejects.toThrow(); projects.setScenario("normal"); store.setScenario("slow"); const controller = new AbortController(); const cancelled = store.prepareTime(scope, row.id, input, "abort", controller.signal); controller.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
  const stale = store.timeOptions(scope, row.id, signal()); runtime.setWorkspace("studio-a-two"); await expect(stale).rejects.toMatchObject({ name: "AbortError" });
});

// 기능 : 프로젝트 조회 중 시나리오가 교체되면 이전 시간 결과를 폐기한다.
it("G59 rejects a late time query when scenario changes inside the project read", async () => {
  const { store, scope, row, projects } = await setup(); const rows = await projects.read(scope, signal()); let enter!: () => void; let release!: () => void; const entered = new Promise<void>(resolve => { enter = resolve; }); const held = new Promise<void>(resolve => { release = resolve; });
  const spy = vi.spyOn(projects, "read").mockImplementation(async () => { enter(); await held; return rows; }); const pending = store.timeOptions(scope, row.id, signal()); await entered; store.setScenario("empty"); release(); await expect(pending).rejects.toMatchObject({ name: "AbortError" }); spy.mockRestore();
});
