import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createTeamStore } from "@/features/team";
import { createProjectStore } from "@/features/projects";
import { createServiceStore } from "@/features/services";
import { createInvoiceStore } from "./create-invoice-store";
import { invoiceTotals, newInvoiceItem, validateInvoiceContent } from "../model/invoice-content";
// 기능 : 서비스·프로젝트 원본과 청구 저장소를 같은 가상 작업공간에 연결한다.
async function setup() { const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const services = createServiceStore(runtime); const store = createInvoiceStore(runtime, projects, clients, { services }); [clients, team, projects, services, store].forEach(value => value.connect()); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; const row = await store.create(scope, { ...store.initialDraft(scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2" }, "create", signal()); return { store, services, projects, scope, row }; }
// 기능 : 독립 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
// 기능 : 서비스 복사·문서 저장·원본 수정/삭제의 값과 ID 독립성을 검증한다.
it("G58 copies services once, saves atomically and retains snapshots after source deletion", async () => {
  const { store, services, projects, scope, row } = await setup(); const projectBefore = projects.current(scope, row.projectId); const source = services.current(scope, "studio-a:service-seed-4")!;
  const item = store.copyService(scope, row.id, newInvoiceItem(row.id).id, source.id); expect(item.description).toContain("reusable flyer"); expect(row.content.items).toHaveLength(0);
  const content = { ...row.content, items: [item], tax: "10", discount: "10", header: { id: `${row.id}:file:header`, name: "header.png", file: new File(["image"], "header.png", { type: "image/png" }) } };
  store.setScenario("write-error"); await expect(store.updateDocument(scope, row.id, 0, { ...row, content }, "save", signal())).rejects.toThrow("preserved"); expect((await store.read(scope, signal())).documents[0]!.totalMinor).toBe(0);
  const [saved, duplicate] = await Promise.all([store.updateDocument(scope, row.id, 0, { ...row, content }, "save", signal()), store.updateDocument(scope, row.id, 0, { ...row, content }, "save", signal())]); expect(saved).toEqual(duplicate); expect(saved.totalMinor).toBe(4950); expect(saved.paidMinor).toBe(0); expect(saved.content.header?.file).toBe(content.header.file);
  const changed = await services.save(scope, source.id, source.revision, { ...source, price: "99" }, "change", signal()); await services.remove(scope, source.id, changed.revision, "remove", signal()); const reread = (await store.read(scope, signal())).documents[0]!;
  expect(reread.content.items[0]!.price).toBe("50.00"); expect(reread.totalMinor).toBe(4950); expect(projects.current(scope, row.projectId)).toEqual(projectBefore);
  const removed = await store.updateDocument(scope, row.id, saved.revision, { ...saved, content: { ...saved.content, items: [] } }, "remove-item", signal()); expect(removed.totalMinor).toBe(0); expect(row.defaults.taxRate).toBe(0);
});
// 기능 : 숫자 정밀도·빈 이름·중복/다른 문서 ID·파일 오류를 저장 전 거부한다.
it("G58 distinguishes zero, blank and decimal precision and preserves ordered item IDs", async () => {
  const { row, store, scope } = await setup(); const item = { ...newInvoiceItem(row.id), name: "Manual", quantity: "1.3333", price: "0.03" }; const content = { ...row.content, items: [item] };
  expect(invoiceTotals(content).total).toBe(4); expect(invoiceTotals({ ...content, items: [{ ...item, quantity: "0" }] }).total).toBe(0);
  for (const price of ["", "-1", "1e3", "NaN", "0.001", "9999999999"]) expect(() => invoiceTotals({ ...content, items: [{ ...item, price }] })).toThrow();
  for (const changed of [{ ...content, items: [{ ...item, name: " " }] }, { ...content, items: [item, item] }, { ...content, items: [{ ...item, id: "other:item:x" }] }, { ...content, tax: "100.01" }, { ...content, logo: { id: `${row.id}:file:bad`, name: "x.txt", file: new File(["x"], "x.txt", { type: "text/plain" }) } }]) await expect(store.updateDocument(scope, row.id, 0, { ...row, content: changed }, crypto.randomUUID(), signal())).rejects.toThrow();
  const second = { ...item, id: newInvoiceItem(row.id).id }; const saved = await store.updateDocument(scope, row.id, 0, { ...row, content: { ...content, items: [second, item] } }, "ordered", signal()); expect(saved.content.items.map(value => value.id)).toEqual([second.id, item.id]);
  expect(() => validateInvoiceContent({ ...content, items: [{ ...item, service: { id: "studio-a-two:service-seed-4", workspaceId: "studio-a-two", revision: 0, currency: "USD" } }] }, row.id, scope.workspaceId)).toThrow();
});
