import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createAuthStore } from "./create-auth-store";

// 기능 : 요청 지연을 메모리 시계로 진행하고 실패도 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 사용자·계정·요청 수명을 독립 검증하는 목 저장소를 만든다.
function setup() { const runtime = createPreviewRuntime(); const auth = createAuthStore(runtime); auth.connect(); runtime.setSession("preview-a"); return { runtime, auth, scope: () => ({ actorId: runtime.getSnapshot().session!.id, workspaceId: runtime.getSnapshot().workspaceId!, revision: runtime.getSnapshot().revision }) }; }
// 기능 : 요청별 취소 신호를 독립 발급한다.
const signal = () => new AbortController().signal;
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());

// 기능 : adapter 취소 자체가 진행 지연을 중단해 다음 의도의 일회 실패를 보존한다.
it("does not consume one-shot failure after cancelling the intent without caller abort", async () => {
  const s = setup(); s.auth.setScenario("fail-once"); const scope = s.scope(), first = s.auth.deletion.begin(scope);
  const pending = s.auth.deletion.confirm(scope, first, true, signal()).catch(error => error);
  s.auth.deletion.cancel(first.requestId); expect(await finish(pending)).toMatchObject({ name: "AbortError" });
  const next = s.auth.deletion.begin(scope); await expect(finish(s.auth.deletion.confirm(scope, next, true, signal()))).rejects.toThrow("failed");
  expect((await finish(s.auth.deletion.confirm(scope, next, true, signal()))).requestId).toBe(next.requestId);
});

// 기능 : 확인 결과는 계정 삭제가 아닌 동일 사용자 요청 receipt와 현재 세션 종료뿐이다.
it("confirms once, preserves accounts and rereads the same receipt without a secret", async () => {
  const s = setup(), scope = s.scope(), before = s.auth.getAccount(scope.actorId), request = s.auth.deletion.begin(scope);
  const first = s.auth.deletion.confirm(scope, request, true, signal());
  const duplicate = s.auth.deletion.confirm(scope, request, true, signal()).catch(error => error);
  const result = await finish(first); expect(await duplicate).toMatchObject({ name: "AbortError" });
  expect(s.runtime.getSnapshot().session).toBeNull(); expect(result.result).toBe("local-confirmation"); expect(s.auth.getSnapshot().loginVariant).toBe("account-confirmation"); expect(s.auth.getSnapshot().notice).toBeNull();
  expect(s.auth.getAccount(scope.actorId)).toEqual(before); s.runtime.setSession("preview-a"); expect(s.auth.deletion.read(s.scope())).toEqual(result);
  const returned = s.auth.deletion.read(s.scope())!; Reflect.set(returned.scope, "actorId", "preview-b"); Reflect.set(returned, "requestId", "changed"); expect(s.auth.deletion.read(s.scope())).toEqual(result);
  expect(Object.keys(result).sort()).toEqual(["accountId", "requestId", "result", "scope", "sessionRevision"]); expect(JSON.stringify(result)).not.toContain("PreviewOnly123!");
  s.runtime.setSession("preview-b"); expect(s.auth.deletion.read(s.scope())).toBeNull(); s.runtime.reset(); s.runtime.setSession("preview-a"); expect(s.auth.deletion.read(s.scope())).toBeNull();
});
// 기능 : 검증 오류와 처리 실패는 세션을 유지하고 같은 의도의 재시도만 완료한다.
it("rejects invalid confirmation and retries the original request after one failure", async () => {
  const s = setup(); s.auth.setScenario("fail-once"); const scope = s.scope(), request = s.auth.deletion.begin(scope);
  await expect(s.auth.deletion.confirm(scope, request, false, signal())).rejects.toThrow("Confirm account deletion before continuing.");
  await expect(finish(s.auth.deletion.confirm(scope, request, true, signal()))).rejects.toThrow("failed"); expect(s.runtime.getSnapshot().session?.id).toBe(scope.actorId); expect(s.auth.deletion.read(scope)).toBeNull();
  expect((await finish(s.auth.deletion.confirm(scope, request, true, signal()))).requestId).toBe(request.requestId);
});
// 기능 : 취소·사용자·작업공간·권한·시나리오 변경의 늦은 완료를 차단한다.
it.each(["cancel", "abort", "actor", "workspace", "denied", "scenario", "reset"])("drops late completion on %s", async change => {
  const s = setup(); s.auth.setScenario("slow"); const scope = s.scope(), request = s.auth.deletion.begin(scope), controller = new AbortController();
  const pending = s.auth.deletion.confirm(scope, request, true, controller.signal).catch(error => error);
  if (change === "cancel") s.auth.deletion.cancel(request.requestId);
  if (change === "abort") controller.abort();
  if (change === "actor") s.runtime.setSession("preview-b");
  if (change === "workspace") s.runtime.setWorkspace("studio-a-two");
  if (change === "denied") s.runtime.setScenario("denied");
  if (change === "scenario") s.auth.setScenario("normal");
  if (change === "reset") { s.runtime.reset(); s.runtime.setSession("preview-a"); }
  expect(await finish(pending)).toMatchObject({ name: "AbortError" }); expect(s.runtime.getSnapshot().session?.id).toBe(change === "actor" ? "preview-b" : "preview-a");
});
// 기능 : 본인 멤버 확인은 지원하되 타인·guest·권한 제한과 요청 대상 변경은 거부한다.
it("allows the member's own account and blocks guest, foreign and altered scopes", async () => {
  const s = setup(); const ownerScope = s.scope(); s.runtime.setSession("preview-b"); const scope = s.scope();
  expect(() => s.auth.deletion.begin(ownerScope)).toThrow(); const request = s.auth.deletion.begin(scope);
  await expect(s.auth.deletion.confirm(scope, { ...request, accountId: "preview-a" }, true, signal())).rejects.toThrow("no longer");
  await finish(s.auth.deletion.confirm(scope, request, true, signal())); expect(() => s.auth.deletion.begin(scope)).toThrow();
  s.runtime.setSession("preview-a"); s.runtime.setScenario("denied"); expect(() => s.auth.deletion.begin(s.scope())).toThrow("unavailable");
});

// 기능 : 수락한 초대의 본인 계정 확인은 회사 소유권 변경이나 계정 파괴 없이 지원한다.
it("supports an accepted invitation identity without transferring workspace ownership", async () => {
  const s = setup();
  s.runtime.openSession({ id: "preview-user-90", name: "Invited preview", role: "member", workspaces: [{ id: "studio-a", name: "Shared studio" }], memberships: { "studio-a": { role: "member", invitation: { teamRowId: "studio-a:invitation-local", role: "Collaborator", projectIds: [], allProjects: false } } } });
  const scope = s.scope(), request = s.auth.deletion.begin(scope);
  expect((await finish(s.auth.deletion.confirm(scope, request, true, signal()))).accountId).toBe("preview-user-90");
  expect(s.auth.getAccount("preview-a")?.session.role).toBe("owner");
});
