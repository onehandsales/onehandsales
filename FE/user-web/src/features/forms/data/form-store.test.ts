import { expect, it } from "vitest";
import { formSetup, formSignal } from "./form-test-setup";
import { formCatalog } from "../model/form-catalog";
import { formTemplates } from "./form-templates";
// 기능 : 전체 수치·Blank Form과 관찰한 검색/중복 분류를 혼동하지 않는다.
it("G44 filters available samples without counting Blank Form or normalizing overlapping categories", () => {
  const catalog = formTemplates(); const result = formCatalog(catalog, " APPLICATION ", "", "", 2);
  expect(catalog).toHaveLength(32); expect(result.filtered).toHaveLength(1); expect(result.visible[0]!.title).toBe("Client Application"); expect(result.visible[0]!.types).toHaveLength(2); expect(result.page).toBe(1);
  expect(formCatalog(catalog, "", "", "Design", 1).filtered).toHaveLength(10); expect(formCatalog(catalog, "missing", "", "", 1).visible).toHaveLength(0);
  expect(formCatalog(catalog, "", "", "", 2).visible[0]!.title).toBe("Client Billing Form");
});
// 기능 : 재시도·중복 요청은 한 ID, 의도적 새 생성은 독립 ID로 저장되는지 확인한다.
it("G44 creates one form per intent and deep-copies template questions and options", async () => {
  const { store, scope } = formSetup(); store.setScenario("write-error");
  await expect(store.create(scope, "form-template:graphic", "first", formSignal())).rejects.toThrow("preserved");
  expect((await store.read(scope, formSignal())).forms).toHaveLength(0);
  await expect(store.create(scope, null, "first", formSignal())).rejects.toThrow("original template");
  const [first, replay] = await Promise.all([store.create(scope, "form-template:graphic", "first", formSignal()), store.create(scope, "form-template:graphic", "first", formSignal())]);
  expect(first.id).toBe(replay.id); expect(first.content.questions).toHaveLength(9); expect(first.createdAt).toBe(Date.UTC(2024, 1, 8, 11, 15));
  const second = await store.create(scope, "form-template:graphic", "second", formSignal()); expect(second.id).not.toBe(first.id);
  expect(first.content.questions[0]!.id).not.toBe(second.content.questions[0]!.id);
  first.content.questions[3]!.options[0]!.label = "mutated";
  expect(store.current(scope, first.id)?.content.questions[3]!.options[0]!.label).toBe("Logo");
  expect(formTemplates().find(value => value.id === "form-template:graphic")?.content?.questions[3]!.options[0]!.label).toBe("Logo");
  expect((await store.read(scope, formSignal())).forms.map(row => row.id)).toEqual([first.id, second.id]);
});
// 기능 : 미수록 템플릿·빈 폼과 취소된 생성의 결과를 구분한다.
it("G44 refuses unknown template content and creates no row on abort", async () => {
  const { store, scope } = formSetup(); await expect(store.create(scope, "form-template:catalog-1", "unknown", formSignal())).rejects.toThrow("currently unavailable");
  const controller = new AbortController(); const pending = store.create(scope, null, "cancel", controller.signal); controller.abort(); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect((await store.read(scope, formSignal())).forms).toHaveLength(0);
  const blank = await store.create(scope, null, "blank", formSignal()); expect(blank.templateId).toBeNull(); expect(blank.content.questions).toEqual([]);
});
// 기능 : 늦은 조회·권한·시나리오·작업공간 이탈이 원본을 노출하거나 저장하지 않게 한다.
it("G44 rejects stale scopes and denied writes and retries reads", async () => {
  const { store, scope, runtime } = formSetup(); store.setScenario("read-error"); await expect(store.read(scope, formSignal())).rejects.toThrow("try again"); expect((await store.read(scope, formSignal())).templates).toHaveLength(32);
  const stale = store.read(scope, formSignal()); store.setScenario("empty"); await expect(stale).rejects.toMatchObject({ name: "AbortError" }); expect((await store.read(scope, formSignal())).templates).toEqual([]);
  store.setScenario("denied"); await expect(store.create(scope, null, "denied", formSignal())).rejects.toThrow("unavailable");
  store.setScenario("normal"); const pending = store.create(scope, null, "switch", formSignal()); runtime.setWorkspace("studio-a-two"); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  runtime.openSession({ id: "preview-user-99", name: "Member", role: "member", workspaces: [{ id: "studio-a", name: "Studio" }] }); const next = runtime.getSnapshot(); await expect(store.create({ actorId: "preview-user-99", workspaceId: "studio-a", revision: next.revision }, null, "member", formSignal())).rejects.toThrow("owner");
});
// 기능 : 동일 앱의 로그아웃·재진입은 저장본을 유지하고 Reset만 초기화한다.
it("G44 preserves memory lifetime and isolates foreign workspace lookup", async () => {
  const { store, scope, runtime } = formSetup(); const row = await store.create(scope, null, "one", formSignal());
  runtime.setWorkspace("studio-a-two"); let state = runtime.getSnapshot(); expect(store.current({ actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }, row.id)).toBeNull();
  runtime.setSession(null); runtime.setSession("preview-a"); state = runtime.getSnapshot(); expect(store.current({ actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }, row.id)).toEqual(row);
  runtime.reset(); runtime.setSession("preview-a"); state = runtime.getSnapshot(); expect((await store.read({ actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }, formSignal())).forms).toEqual([]);
});
