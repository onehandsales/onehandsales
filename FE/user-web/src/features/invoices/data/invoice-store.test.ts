import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createInvoiceStore } from "./create-invoice-store";
import { validateInvoiceDefaults, selectInvoices } from "../model/invoice-values";

// 기능 : 실제 기존 저장소와 연결한 새 메모리 업무 문맥을 준비한다.
function setup() { const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const store = createInvoiceStore(runtime, projects, clients); [clients, team, projects, store].forEach(value => value.connect()); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); return { runtime, projects, clients, store, scope: { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision } }; }
// 기능 : 각 조회·저장에 별도의 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
// 기능 : 저장된 기본값의 새 문서 복사·명시적 중복 재시도와 기존 금액 불변을 검증한다.
it("G55 snapshots saved defaults independently without creating or repricing an invoice", async () => {
  const { store, scope, projects } = setup(); const before = await store.read(scope, signal()); const projectBefore = projects.current(scope, before.invoices[0]!.projectId); const oldCopy = store.documentDefaults(scope);
  const input = { ...before.defaults, values: { ...before.defaults.values, lateFee: "10.0", taxRate: "5.0", dueDays: "0", taxId: "LOCAL-0", note: "First\nSecond" } };
  const [saved, replay] = await Promise.all([store.saveDefaults(scope, input, "once", signal()), store.saveDefaults(scope, input, "once", signal())]); expect(saved).toEqual(replay); expect(saved.revision).toBe(1);
  const nextCopy = store.documentDefaults(scope); expect(nextCopy).toMatchObject({ lateFee: 10, taxRate: 5, dueDays: 0, sourceRevision: 1 }); expect(oldCopy.taxRate).toBe(0); nextCopy.taxRate = 99;
  expect(store.documentDefaults(scope).taxRate).toBe(5); expect((await store.read(scope, signal())).invoices).toEqual(before.invoices); expect(projects.current(scope, before.invoices[0]!.projectId)).toEqual(projectBefore);
  const presentation = { ...before.presentation, values: { ...before.presentation.values, layout: "Foundation" as const, tipping: true, partialPayments: true } }; await store.savePresentation(scope, presentation, "display", signal());
  const after = await store.read(scope, signal()); expect(after.defaults).toEqual(saved); expect(after.invoices).toEqual(before.invoices); expect(after.presentation.values.tipping).toBe(true);
});
// 기능 : 공란·0·소수·과도한 값과 명시적 후속 표본 ID를 구분한다.
it("G55 validates raw values and keeps captured samples separate from settings", async () => {
  const { store, scope } = setup(); const initial = await store.read(scope, signal()); const values = initial.defaults.values;
  for (const taxRate of ["-1", "100.01", "1e2", "1.001", "NaN", "1."]) expect(() => validateInvoiceDefaults({ ...values, taxRate })).toThrow();
  expect(validateInvoiceDefaults({ ...values, taxRate: "0", lateFee: "0.25", dueDays: "0" })).toMatchObject({ taxRate: "0", lateFee: "0.25", dueDays: "0" });
  await store.saveDefaults(scope, { ...initial.defaults, values: { ...values, taxRate: "", lateFee: "", dueDays: "" } }, "empty", signal()); expect(store.documentDefaults(scope)).toMatchObject({ taxRate: null, lateFee: null, dueDays: 30 });
  store.setSample("later"); const later = await store.read(scope, signal()); expect(later.invoices.map(row => row.totalMinor)).toEqual([2100, 551775, 7004]); expect(later.invoices.every(row => row.paidMinor === 0)).toBe(true); expect(later.invoices.map(row => row.id)).not.toContain(initial.invoices[0]!.id);
  expect(selectInvoices(later.invoices, "1001", "", "number", "asc")[0]!.totalMinor).toBe(7004); expect(selectInvoices(later.invoices, "", "other:team-project-2", "issued", "asc")).toEqual([]); store.setSample("initial"); expect((await store.read(scope, signal())).invoices).toEqual(initial.invoices);
});
// 기능 : 실패·취소·scope 변경·낡은 revision이 저장을 오염시키지 않는지 검증한다.
it("G55 preserves settings on failure, cancellation, stale revisions and workspace changes", async () => {
  const { store, scope, runtime } = setup(); const initial = await store.read(scope, signal()); const input = { ...initial.defaults, values: { ...initial.defaults.values, taxRate: "5" } };
  store.setScenario("write-error"); await expect(store.saveDefaults(scope, input, "retry", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).defaults).toEqual(initial.defaults); await store.saveDefaults(scope, input, "retry", signal()); await expect(store.saveDefaults(scope, input, "stale", signal())).rejects.toThrow("changed");
  const saved = (await store.read(scope, signal())).defaults; store.setScenario("slow"); const controller = new AbortController(); const cancelled = store.saveDefaults(scope, { ...saved, values: { ...saved.values, taxRate: "80" } }, "cancel", controller.signal); controller.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
  const late = store.saveDefaults(scope, saved, "scope", signal()); runtime.setWorkspace("studio-a-two"); await expect(late).rejects.toMatchObject({ name: "AbortError" }); const state = runtime.getSnapshot(); const other = { ...scope, workspaceId: state.workspaceId!, revision: state.revision }; expect(store.documentDefaults(other).taxRate).toBe(0); runtime.setWorkspace("studio-a"); expect(store.documentDefaults({ ...scope, revision: runtime.getSnapshot().revision }).taxRate).toBe(5);
});
// 기능 : 조회 실패·빈 표본·권한 오류를 분리하고 멤버 쓰기를 차단한다.
it("G55 distinguishes empty, failed and forbidden reads from settings permissions", async () => {
  const { store, scope, runtime } = setup(); store.setScenario("read-error"); await expect(store.read(scope, signal())).rejects.toThrow("load"); expect((await store.read(scope, signal())).invoices).toHaveLength(1); store.setScenario("empty"); expect((await store.read(scope, signal())).invoices).toEqual([]); store.setScenario("denied"); await expect(store.read(scope, signal())).rejects.toThrow("unavailable"); runtime.setSession("preview-b"); const state = runtime.getSnapshot(); const member = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; const data = await store.read(member, signal()); await expect(store.saveDefaults(member, data.defaults, "member", signal())).rejects.toThrow("owner");
});
// 기능 : 요청 후 호출자가 입력 메타데이터를 바꿔도 첫 제출 전체 snapshot과 독립 설정을 보존한다.
it("G55 freezes setting metadata before awaiting and keeps cancelled failures available", async () => {
  const { store, scope } = setup(); const before = await store.read(scope, signal());
  const input = structuredClone(before.defaults); input.values.note = "한글, 줄\n둘";
  const pending = store.saveDefaults(scope, input, "metadata", signal()); input.id = "other"; input.revision = 99; input.values.note = "changed";
  const saved = await pending; expect(saved.values.note).toBe("한글, 줄\n둘"); expect(saved.id).toBe(before.defaults.id);
  const display = structuredClone(before.presentation); display.values.layout = "Classic";
  const saving = store.savePresentation(scope, display, "presentation", signal()); display.workspaceId = "other"; display.revision = 77; display.values.layout = "Studio";
  expect((await saving).values.layout).toBe("Classic");
  store.setScenario("write-error"); const controller = new AbortController(); const cancelled = store.saveDefaults(scope, saved, "cancelled", controller.signal); controller.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
  await expect(store.saveDefaults(scope, saved, "next", signal())).rejects.toThrow("preserved");
  expect((await store.read(scope, signal())).invoices).toEqual(before.invoices);
});
