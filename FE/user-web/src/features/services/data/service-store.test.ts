import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createServiceStore } from "./create-service-store";
import { serviceTemplates } from "./service-seed";
import { serviceDraft, serviceValues } from "../model/service-values";

// 기능 : 현재 계정·workspace의 요청 문맥을 만든다.
function scope(runtime: ReturnType<typeof createPreviewRuntime>) { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
// 기능 : 새 앱과 같은 서비스 공급자 수명을 준비한다.
function setup() { const runtime = createPreviewRuntime(); const store = createServiceStore(runtime); store.connect(); runtime.setSession("preview-a"); return { runtime, store, s: scope(runtime) }; }
// 기능 : 각 요청에 독립 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
const backlog = "service-template:backlog";
// 기능 : 복사 ID·원본·동명 서비스·분류 독립성과 가격 snapshot을 검증한다.
it("G35 copies once per intent, rereads IDs, preserves category identity and independent document snapshots", async () => {
  const { store, s } = setup(); const initial = await store.read(s, signal()); expect(initial.services).toHaveLength(10);
  const [a, replay] = await Promise.all([store.copy(s, backlog, "intent", signal()), store.copy(s, backlog, "intent", signal())]); expect(a.id).toBe(replay.id); expect(a.templateId).toBe(backlog); expect(store.current(s,a.id)).toEqual(a);
  const b = await store.copy(s, backlog, "another", signal()); expect(b.id).not.toBe(a.id); expect(b.categoryId).toBe(a.categoryId); const documentSnapshot = store.current(s,a.id)!;
  const edited = await store.save(s, a.id, a.revision, { ...serviceDraft(a), name: "Changed", price: "12.34" }, "edit", signal()); expect(edited.priceMinor).toBe(1234); expect(documentSnapshot.priceMinor).toBe(10000); expect(store.current(s,b.id)?.priceMinor).toBe(10000); expect(serviceTemplates().find(row=>row.id===backlog)?.priceMinor).toBe(10000);
  await store.remove(s, a.id, edited.revision, "delete", signal()); await store.remove(s, a.id, edited.revision, "delete", signal()); expect(store.current(s,a.id)).toBeNull(); expect(documentSnapshot.priceMinor).toBe(10000); expect(store.current(s,b.id)).toEqual(b);
  await expect(store.copy(s,backlog,"intent",signal())).rejects.toThrow("unavailable"); expect((await store.read(s,signal())).categories).toHaveLength(initial.categories.length+1);
});
// 기능 : 가격·단위·통화·이름 검증과 미수록 입력 정책을 고정한다.
it("G35 validates explicit mock price precision and independent IDs rather than names", async () => {
  const { store,s } = setup(); const draft = { ...serviceDraft(), name: "Same", price: "0" };
  for (const price of ["", "-1", "1.001", "Infinity", "1e3", "1000000000"]) expect(() => serviceValues({ ...draft,price })).toThrow("price");
  expect(() => serviceValues({ ...draft, name: " " })).toThrow("name");
  const first = await store.save(s,null,0,draft,"one",signal()); const second = await store.save(s,null,0,draft,"two",signal()); expect(first.id).not.toBe(second.id); expect(first.priceMinor).toBe(0);
  await expect(store.save(s,null,0,{ ...draft, categoryId: "other:category" },"bad",signal())).rejects.toThrow("workspace");
  const data = await store.read(s,signal()); data.services[0]!.name="Leaked"; data.categories[0]!.name="Leaked"; expect((await store.read(s,signal())).services[0]!.name).not.toBe("Leaked"); expect((await store.read(s,signal())).categories[0]!.name).not.toBe("Leaked");
});
// 기능 : 저장·삭제 실패와 요청 중 취소는 원본·분류·개수를 유지한다.
it("G35 preserves drafts and rows on failure, retry, cancellation and stale revisions", async () => {
  const {store,s}=setup(); store.setScenario("write-error"); await expect(store.copy(s,backlog,"retry",signal())).rejects.toThrow("preserved"); expect((await store.read(s,signal())).categories).toHaveLength(4);
  const row=await store.copy(s,backlog,"retry",signal()); expect((await store.read(s,signal())).services).toHaveLength(11);
  store.setScenario("write-error"); await expect(store.save(s,row.id,0,{...serviceDraft(row),price:"50"},"edit",signal())).rejects.toThrow("preserved"); expect(store.current(s,row.id)?.priceMinor).toBe(10000);
  const changed=await store.save(s,row.id,0,{...serviceDraft(row),price:"50"},"edit",signal()); expect(changed.revision).toBe(1);
  await expect(store.save(s,row.id,0,serviceDraft(row),"stale",signal())).rejects.toThrow("changed");
  store.setScenario("slow"); const controller=new AbortController(); const pending=store.remove(s,row.id,1,"abort",controller.signal); controller.abort(); await expect(pending).rejects.toMatchObject({name:"AbortError"}); expect(store.current(s,row.id)?.revision).toBe(1);
  store.setScenario("write-error"); await expect(store.remove(s,row.id,1,"delete",signal())).rejects.toThrow("preserved"); expect(store.current(s,row.id)).not.toBeNull(); await store.remove(s,row.id,1,"delete",signal()); expect(store.current(s,row.id)).toBeNull();
});
// 기능 : workspace 이동·로그아웃·Reset·권한·빈 상태·읽기 실패를 분리 검증한다.
it("G35 isolates scope and role, aborts late commits and keeps the existing memory lifetime", async () => {
  const {runtime,store,s}=setup(); const row=await store.copy(s,backlog,"saved",signal()); store.setScenario("slow"); const pending=store.copy(s,backlog,"late",signal()); runtime.setWorkspace("studio-a-two"); await expect(pending).rejects.toMatchObject({name:"AbortError"}); expect(store.current(scope(runtime),row.id)).toBeNull(); expect((await store.read(scope(runtime),signal())).services).toHaveLength(10);
  runtime.setSession(null); runtime.setSession("preview-a"); expect(store.current(scope(runtime),row.id)).toEqual(row);
  const owner=runtime.getSnapshot().session!; runtime.openSession({...owner,role:"member",memberships:{"studio-a":{role:"member"}}}); await expect(store.copy(scope(runtime),backlog,"member",signal())).rejects.toThrow("owner"); expect(store.current(scope(runtime),row.id)).toEqual(row);
  store.setScenario("read-error"); await expect(store.read(scope(runtime),signal())).rejects.toMatchObject({kind:"read"}); expect((await store.read(scope(runtime),signal())).services).toHaveLength(11);
  store.setScenario("empty"); expect((await store.read(scope(runtime),signal())).services).toHaveLength(0); store.setScenario("denied"); await expect(store.read(scope(runtime),signal())).rejects.toMatchObject({kind:"denied"});
  runtime.reset(); runtime.setSession("preview-a"); expect((await store.read(scope(runtime),signal())).services).toHaveLength(10); expect(store.current(scope(runtime),row.id)).toBeNull();
});
// 기능 : 표본 메타데이터 복사·정상 publish·외부 범위 세대와 취소의 원자성을 구분한다.
it("G35 clones catalog metadata and separates writes from context invalidation", async () => {
  const { store, runtime, s } = setup(); const original = store.templates(s); const catalog = store.templates(s); catalog[0]!.category.name = 'Changed'; catalog[0]!.name = 'Changed'; expect(store.templates(s)).toEqual(original);
  const context = store.getSnapshot().contextRevision; await store.copy(s,backlog,'first',signal()); expect(store.getSnapshot().contextRevision).toBe(context);
  store.setScenario('write-error'); expect(store.getSnapshot().contextRevision).toBeGreaterThan(context); const controller = new AbortController(); const pending = store.copy(s,'service-template:coaching','cancel',controller.signal); controller.abort(); await expect(pending).rejects.toMatchObject({name:'AbortError'});
  await expect(store.copy(s,backlog,'failure',signal())).rejects.toThrow('preserved'); const data = await store.read(s,signal()); expect(data.services).toHaveLength(11); expect(data.categories).toHaveLength(5);
  const owner = runtime.getSnapshot().session!; runtime.openSession({...owner,role:'member',memberships:{'studio-a':{role:'member'}}}); const member = scope(runtime); const row = store.current(member,data.services[0]!.id)!;
  await expect(store.save(member,row.id,row.revision,serviceDraft(row),'member-save',signal())).rejects.toThrow('owner'); await expect(store.remove(member,row.id,row.revision,'member-delete',signal())).rejects.toThrow('owner'); expect(store.templates(member)).toEqual(original);
});
