import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientModeStore } from "./create-client-mode-store";
// 기능 : 취소와 실패를 즉시 수신하며 목 지연만 진행한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 각 테스트에 본인 계정과 독립된 읽기 경계를 만든다.
function setup() { const runtime = createPreviewRuntime(); runtime.setSession("preview-a"); const store = createClientModeStore(runtime), stop = store.connect(); return { runtime, store, stop, scope: () => { const p = runtime.getSnapshot(); return { actorId: p.session!.id, workspaceId: p.workspaceId!, revision: p.revision }; } }; }
// 기능 : 이전 요청과 독립된 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 작업공간 역할과 개인 계정 모드를 분리하며 조회가 현재 세션을 변경하지 않음을 확인한다.
it("reads one personal Contractor sample across workspaces and keeps other users independent", async () => {
 const s = setup(); try { const before = s.runtime.getSnapshot(); const original = await finish(s.store.read(s.scope(), "preview-a", signal())); expect(s.runtime.getSnapshot()).toBe(before);
 expect(original).toEqual({ id: "preview-a:client-mode", accountId: "preview-a", mode: "contractor" });
 s.runtime.setWorkspace("studio-a-two"); expect(await finish(s.store.read(s.scope(), "preview-a", signal()))).toEqual(original);
 s.runtime.setSession("preview-b"); expect(await finish(s.store.read(s.scope(), "preview-b", signal()))).toEqual({ id: "preview-b:client-mode", accountId: "preview-b", mode: "contractor" });
 s.runtime.setSession(null); s.runtime.setSession("preview-a"); expect(await finish(s.store.read(s.scope(), "preview-a", signal()))).toEqual(original);
 s.runtime.reset(); s.runtime.setSession("preview-a"); expect(await finish(s.store.read(s.scope(), "preview-a", signal()))).toEqual(original);
 } finally { s.stop(); }
});
// 기능 : 실패 후 같은 ID 재조회와 중복 조회가 모드 저장이나 역할 변경을 만들지 않는다.
it("retries the same account without activating a mode and separates missing from denied", async () => {
 const s = setup(); try { const before = s.runtime.getSnapshot(); s.store.setScenario("read-error"); await expect(finish(s.store.read(s.scope(), "preview-a", signal()))).rejects.toThrow("Retry the same account");
 const [a,b] = await finish(Promise.all([s.store.read(s.scope(), "preview-a", signal()), s.store.read(s.scope(), "preview-a", signal())])); expect(a).toEqual(b); expect(a.mode).toBe("contractor"); expect(s.runtime.getSnapshot()).toBe(before);
 await expect(finish(s.store.read(s.scope(), "preview-b", signal()))).rejects.toMatchObject({ kind: "denied" });
 s.store.setScenario("missing"); await expect(finish(s.store.read(s.scope(), "preview-a", signal()))).rejects.toMatchObject({ kind: "missing" });
 s.store.setScenario("denied"); await expect(finish(s.store.read(s.scope(), "preview-a", signal()))).rejects.toMatchObject({ kind: "denied" });
 } finally { s.stop(); }
});
// 기능 : 취소·사용자·작업공간·권한·시나리오 변경 뒤 늦은 결과를 폐기한다.
it.each(["abort", "user", "workspace", "access", "scenario", "logout", "reset"])("discards late reads after %s", async action => {
 const s = setup(); try { s.store.setScenario("slow"); const controller = new AbortController(); const pending = s.store.read(s.scope(), "preview-a", controller.signal);
 if(action === "abort") controller.abort(); else if(action === "user") s.runtime.setSession("preview-b"); else if(action === "workspace") s.runtime.setWorkspace("studio-a-two"); else if(action === "access") s.runtime.setScenario("denied"); else if(action === "scenario") s.store.setScenario("normal"); else if(action === "logout") s.runtime.setSession(null); else s.runtime.reset();
 await expect(finish(pending)).rejects.toMatchObject({ name: "AbortError" });
 } finally { s.stop(); }
});
// 기능 : 같은 시나리오를 다시 선택해도 진행 중인 조회와 최초 대상 ID가 유지된다.
it("does not invalidate a read when the same scenario is reselected", async () => {
 const s = setup(); try { s.store.setScenario("slow"); const before = s.store.getSnapshot(), pending = s.store.read(s.scope(), "preview-a", signal()); s.store.setScenario("slow"); expect(s.store.getSnapshot()).toBe(before); expect((await finish(pending)).id).toBe("preview-a:client-mode"); } finally { s.stop(); }
});

// 기능 : 취소된 조회는 일회 실패를 소비하지 않고 초대 사용자도 본인 표본만 읽는다.
it("preserves one-shot failure after cancellation and supports an invited identity", async () => {
 const s = setup(); try {
  s.store.setScenario("read-error"); const controller = new AbortController(), pending = s.store.read(s.scope(), "preview-a", controller.signal); controller.abort();
  await expect(finish(pending)).rejects.toMatchObject({ name: "AbortError" });
  await expect(finish(s.store.read(s.scope(), "preview-a", signal()))).rejects.toMatchObject({ kind: "read" });
  const result = await finish(s.store.read(s.scope(), "preview-a", signal())); Reflect.set(result, "mode", "client"); expect((await finish(s.store.read(s.scope(), "preview-a", signal()))).mode).toBe("contractor");
  s.runtime.openSession({ id: "preview-user-90", name: "Invited", role: "member", workspaces: [{ id: "studio-a", name: "Studio" }], memberships: { "studio-a": { role: "member", invitation: { teamRowId: "invitation", role: "Collaborator", projectIds: [], allProjects: false } } } });
  expect((await finish(s.store.read(s.scope(), "preview-user-90", signal()))).id).toBe("preview-user-90:client-mode");
 } finally { s.stop(); }
});
