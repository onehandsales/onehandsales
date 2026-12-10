import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createNotificationStore } from "./create-notification-store";
import { notificationDraft, type NotificationSettings } from "../model/notification-types";
// 기능 : 취소·실패까지 수신하고 메모리 목 시계만 진행한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 현재 본인 사용자·작업공간 문맥으로 독립 저장소를 구성한다.
function setup() { const runtime = createPreviewRuntime(); runtime.setSession("preview-a"); const store = createNotificationStore(runtime), stop = store.connect(); return { runtime, store, stop, scope: () => { const p = runtime.getSnapshot(); return { actorId: p.session!.id, workspaceId: p.workspaceId!, revision: p.revision }; } }; }
// 기능 : 관찰된 두 항목만 해제하는 고정 저장 의도를 만든다.
function intent(saved: NotificationSettings, requestId = "save") { return { requestId, settingsId: saved.id, revision: saved.revision, draft: { ...notificationDraft(saved), articles: false, features: false } }; }
// 기능 : 각 요청에 새 취소 신호를 제공한다.
function signal() { return new AbortController().signal; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 사용자 소유 선호와 브라우저 공유 모의 상태·Reset 수명을 대조한다.
it("keeps two unchecked values and three values plus timer across workspaces, independently of browser state", async () => {
 const s = setup(); try { const original = await finish(s.store.read(s.scope(), signal())); const saved = await finish(s.store.save(s.scope(), intent(original), signal())); expect(saved).toMatchObject({ articles: false, features: false, app: true, subscription: true, tasks: true, timerMinutes: 360, revision: 1 });
 s.store.setDesktop(s.scope(), "denied"); s.runtime.setWorkspace("studio-a-two"); expect(await finish(s.store.read(s.scope(), signal()))).toEqual(saved);
 s.runtime.setSession("preview-b"); const member = await finish(s.store.read(s.scope(), signal())); expect(member.articles).toBe(true); expect(s.store.getSnapshot().desktop).toBe("denied"); expect((await finish(s.store.save(s.scope(), intent(member), signal()))).revision).toBe(1);
 s.runtime.setSession(null); s.runtime.setSession("preview-a"); expect(await finish(s.store.read(s.scope(), signal()))).toEqual(saved);
 s.runtime.reset(); s.runtime.setSession("preview-a"); expect((await finish(s.store.read(s.scope(), signal()))).revision).toBe(0); expect(s.store.getSnapshot().desktop).toBe("default");
 } finally { s.stop(); }
});
// 기능 : 실패 재시도·중복 클릭·같은 값 재선택·충돌을 독립적으로 검증한다.
it("freezes retry input and commits concurrent duplicates only once", async () => { const s = setup(); try {
 const original = await finish(s.store.read(s.scope(), signal())); const input = intent(original); s.store.setScenario("save-error"); await expect(finish(s.store.save(s.scope(), input, signal()))).rejects.toThrow("original input");
 await expect(finish(s.store.save(s.scope(), { ...input, draft: { ...input.draft, timerMinutes: "100" } }, signal()))).rejects.toThrow("original");
 const [a,b] = await finish(Promise.all([s.store.save(s.scope(), input, signal()),s.store.save(s.scope(), input, signal())])); expect(a).toEqual(b); expect(a!.revision).toBe(1);
 expect((await finish(s.store.save(s.scope(), intent(a!, "same"), signal()))).revision).toBe(1);
 await expect(finish(s.store.save(s.scope(), intent(original, "stale"), signal()))).rejects.toThrow("changed");
 } finally { s.stop(); } });
// 기능 : 타이머 미지원 값·타인 ID·실패 조회·권한 오류는 저장값을 바꾸지 않는다.
it("rejects invalid timer input, foreign IDs and unavailable access", async () => { const s = setup(); try { const original = await finish(s.store.read(s.scope(), signal()));
 for(const value of ["", " ", "0", "-1", "1.5", "x", "10081", "1e2", "9".repeat(20)]) { const input = intent(original, `invalid-${value}`); await expect(finish(s.store.save(s.scope(), { ...input, draft: { ...input.draft, timerMinutes: value } }, signal()))).rejects.toThrow("whole number"); }
 await expect(finish(s.store.save(s.scope(), { ...intent(original), settingsId: "preview-b:notification-settings" }, signal()))).rejects.toThrow("own");
 expect(await finish(s.store.read(s.scope(), signal()))).toEqual(original); s.store.setScenario("read-error"); await expect(finish(s.store.read(s.scope(), signal()))).rejects.toThrow("load"); expect(await finish(s.store.read(s.scope(), signal()))).toEqual(original);
 s.store.setScenario("denied"); await expect(finish(s.store.read(s.scope(), signal()))).rejects.toThrow("unavailable"); s.store.setScenario("missing"); await expect(finish(s.store.read(s.scope(), signal()))).rejects.toThrow("Notification settings are unavailable.");
 } finally { s.stop(); } });
// 기능 : 취소·다른 사용자·작업공간·시나리오로 바뀐 늦은 저장을 차단한다.
it("does not commit cancelled or stale requests", async () => { const s = setup(); try { const original = await finish(s.store.read(s.scope(), signal())); s.store.setScenario("slow"); const controller = new AbortController(); const pending = s.store.save(s.scope(), intent(original), controller.signal); controller.abort(); await expect(finish(pending)).rejects.toThrow();
 const late = s.store.save(s.scope(), intent(original, "late"), signal()); s.runtime.setWorkspace("studio-a-two"); await expect(finish(late)).rejects.toThrow("context changed"); expect(await finish(s.store.read(s.scope(), signal()))).toEqual(original);
 s.store.setScenario("slow"); const another = s.store.save(s.scope(), intent(original, "user"), signal()); s.runtime.setSession("preview-b"); await expect(finish(another)).rejects.toThrow("context changed"); expect((await finish(s.store.read(s.scope(), signal()))).revision).toBe(0);
 } finally { s.stop(); } });
// 기능 : 취소 요청은 일회 실패를 소비하지 않고 확정 반환값은 원본과 독립이다.
it("keeps failure after cancellation and validates simulated state independently", async () => {
 const s = setup(); try {
  const original = await finish(s.store.read(s.scope(), signal())); s.store.setScenario("save-error"); const controller = new AbortController(); const cancelled = s.store.save(s.scope(), intent(original, "cancel"), controller.signal); controller.abort(); await expect(finish(cancelled)).rejects.toThrow();
  const input = { ...intent(original, "retry"), draft: { ...intent(original).draft, timerMinutes: "10080" } };
  await expect(finish(s.store.save(s.scope(), input, signal()))).rejects.toThrow("Unable to save"); const value = await finish(s.store.save(s.scope(), input, signal())); value.tasks = false; value.timerMinutes = 1;
  expect(await finish(s.store.read(s.scope(), signal()))).toMatchObject({ tasks: true, timerMinutes: 10080, revision: 1 });
  expect(() => s.store.setDesktop(s.scope(), "invalid" as "granted")).toThrow("Invalid simulated"); expect(s.store.getSnapshot().desktop).toBe("default"); s.store.setScenario("denied"); expect(() => s.store.setDesktop(s.scope(), "granted")).toThrow("unavailable");
 } finally { s.stop(); }
});

// 기능 : 입력 객체에 섞인 저장 메타데이터가 본인 ID·revision을 덮어쓰지 않는다.
it("keeps stored identity and revision out of editable input", async () => {
  const s = setup(); try {
    const signal = new AbortController().signal, previous = await finish(s.store.read(s.scope(), signal));
    const input = intent(previous);
    const draft = { ...input.draft, id: "foreign-id", userId: "preview-b", revision: 999 };
    const saved = await finish(s.store.save(s.scope(), { ...input, draft }, signal));
    expect(saved.id).toBe(previous.id); expect(saved.userId).toBe(previous.userId); expect(saved.revision).toBe(1);
    expect(await finish(s.store.read(s.scope(), signal))).toEqual(saved);
  } finally { s.stop(); }
});
