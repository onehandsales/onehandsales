import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createAuthStore } from "@/features/mock-auth";
import { createProfileStore } from "./create-profile-store";
import type { Profile } from "../model/profile-types";
// 기능 : 비동기 목 요청의 오류까지 수신하면서 메모리 시계만 진행한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 기존 가상 계정을 그대로 사용하는 개인 저장소 환경을 만든다.
function setup() { const runtime = createPreviewRuntime(); const auth = createAuthStore(runtime); runtime.setSession("preview-a"); const store = createProfileStore(runtime, auth); const stop = store.connect(); return { runtime, auth, store, stop, scope: () => { const p = runtime.getSnapshot(); return { actorId: p.session!.id, workspaceId: p.workspaceId!, revision: p.revision }; } }; }
// 기능 : 테스트 저장 의도를 불변 입력과 독립 요청 ID로 만든다.
function intent(profile: Profile, requestId = "save") { return { requestId, profileId: profile.id, revision: profile.revision, draft: { firstName: "지은", lastName: "김", email: "jieun@example.test", title: "Designer", photo: null as File | null } }; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 개인 설정은 같은 사용자 작업공간 간 공유하되 인증 정보·다른 사용자에는 전파하지 않는다.
it("owns a single profile by user and preserves authentication across workspaces and logout", async () => {
  const s = setup(); const auth = s.auth.getAccount("preview-a");
  try {
    const first = await finish(s.store.read(s.scope(), new AbortController().signal)); const next = await finish(s.store.save(s.scope(), intent(first), new AbortController().signal));
    s.runtime.setWorkspace("studio-a-two"); expect(await finish(s.store.read(s.scope(), new AbortController().signal))).toEqual(next);
    s.runtime.setSession("preview-b"); const member = await finish(s.store.read(s.scope(), new AbortController().signal)); expect(member.userId).toBe("preview-b");
    expect((await finish(s.store.save(s.scope(), intent(member), new AbortController().signal))).firstName).toBe("지은");
    s.runtime.setSession(null); s.runtime.setSession("preview-a"); expect(await finish(s.store.read(s.scope(), new AbortController().signal))).toEqual(next); expect(s.auth.getAccount("preview-a")).toEqual(auth);
    s.runtime.reset(); s.runtime.setSession("preview-a"); expect((await finish(s.store.read(s.scope(), new AbortController().signal))).revision).toBe(0);
  } finally { s.stop(); }
});
// 기능 : 실패 재시도와 중복 요청은 같은 사진·revision으로 한 번만 확정한다.
it("freezes retry input, deduplicates a photo save and rejects changed intent or revision", async () => {
  const s = setup(); try {
    const profile = await finish(s.store.read(s.scope(), new AbortController().signal)); const input = intent(profile); input.draft.photo = new File(["decoded by UI"], "p.png", { type: "image/png" });
    s.store.setScenario("save-error"); await expect(finish(s.store.save(s.scope(), input, new AbortController().signal))).rejects.toThrow("Unable to save");
    await expect(finish(s.store.save(s.scope(), { ...input, draft: { ...input.draft, title: "Changed retry" } }, new AbortController().signal))).rejects.toThrow("original");
    const pair = await finish(Promise.all([s.store.save(s.scope(), input, new AbortController().signal), s.store.save(s.scope(), input, new AbortController().signal)])); expect(pair[0]).toEqual(pair[1]); expect(pair[0]!.revision).toBe(1); expect(pair[0]!.photoId).toBe("preview-a:profile:photo:save");
    await expect(finish(s.store.save(s.scope(), intent(profile, "stale"), new AbortController().signal))).rejects.toThrow("changed");
    const unchanged = await finish(s.store.save(s.scope(), { requestId: "same", profileId: pair[0]!.id, revision: 1, draft: input.draft }, new AbortController().signal)); expect(unchanged.revision).toBe(1); expect(unchanged.photoId).toBe(pair[0]!.photoId);
  } finally { s.stop(); }
});
// 기능 : 취소·접근 문맥 변경·타인 ID·권한 제한이 저장을 차단하는지 확인한다.
it("rejects cancelled, stale, denied and foreign profile requests", async () => {
  const s = setup(); try {
    const p = await finish(s.store.read(s.scope(), new AbortController().signal)); s.store.setScenario("slow"); const controller = new AbortController(); const pending = s.store.save(s.scope(), intent(p), controller.signal); controller.abort(); await expect(finish(pending)).rejects.toThrow();
    const late = s.store.save(s.scope(), intent(p, "late"), new AbortController().signal); s.runtime.setWorkspace("studio-a-two"); await expect(finish(late)).rejects.toThrow("context changed");
    await expect(finish(s.store.save(s.scope(), { ...intent(p), profileId: "preview-b:profile" }, new AbortController().signal))).rejects.toThrow("own profile");
    expect((await finish(s.store.read(s.scope(), new AbortController().signal))).revision).toBe(0);
    s.store.setScenario("denied"); await expect(finish(s.store.read(s.scope(), new AbortController().signal))).rejects.toThrow("unavailable"); expect(s.store.display(s.scope())).toBeNull();
  } finally { s.stop(); }
});
// 기능 : 사진 파일·이메일 형식·필수 이름 검증은 기존 저장값을 훼손하지 않는다.
it("validates input without committing credentials or invalid photo bytes", async () => {
  const s = setup(); try { const p = await finish(s.store.read(s.scope(), new AbortController().signal));
    for (const patch of [{ firstName: "   " }, { email: "not-an-email" }, { title: "x".repeat(161) }, { photo: new File([], "empty.png", { type: "image/png" }) }]) {
      const input = intent(p, crypto.randomUUID()); await expect(finish(s.store.save(s.scope(), { ...input, draft: { ...input.draft, ...patch } }, new AbortController().signal))).rejects.toThrow();
    }
    expect(await finish(s.store.read(s.scope(), new AbortController().signal))).toEqual(p);
  } finally { s.stop(); }
});
// 기능 : 취소된 쓰기는 일회 실패를 소비하지 않고 반환 메타데이터는 원본과 독립이다.
it("preserves one-shot failure on abort and isolates returned metadata", async () => {
  const s = setup(); try {
    const original = await finish(s.store.read(s.scope(), new AbortController().signal)); s.store.setScenario("save-error");
    const controller = new AbortController(); const cancelled = s.store.save(s.scope(), intent(original, "cancelled"), controller.signal); controller.abort(); await expect(finish(cancelled)).rejects.toThrow();
    await expect(finish(s.store.save(s.scope(), intent(original, "new"), new AbortController().signal))).rejects.toThrow("Unable to save");
    const value = await finish(s.store.save(s.scope(), intent(original, "new"), new AbortController().signal)); value.title = "mutated return";
    expect((await finish(s.store.read(s.scope(), new AbortController().signal))).title).toBe("Designer");
  } finally { s.stop(); }
});
// 기능 : 기존 UTF-16 길이·가상 이메일·trim 경계를 새 제품 정책 없이 검증한다.
it("keeps existing exact string limits and trimmed values", async () => {
  const s = setup(); try {
    const original = await finish(s.store.read(s.scope(), new AbortController().signal)); const input = intent(original, "limits"); input.draft.firstName = "가".repeat(120); input.draft.lastName = "😀".repeat(60); input.draft.title = "직".repeat(160); input.draft.email = " member@example.invalid ";
    const result = await finish(s.store.save(s.scope(), input, new AbortController().signal)); expect(result.email).toBe("member@example.invalid"); expect(result.lastName.length).toBe(120);
    await expect(finish(s.store.save(s.scope(), { ...input, requestId: "long", revision: result.revision, draft: { ...input.draft, lastName: "😀".repeat(61) } }, new AbortController().signal))).rejects.toThrow();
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

// 기능 : 정상 이메일 가입값을 내부 ID로 바꾸지 않고 개인 이메일 저장·재조회를 검증한다.
it("review-20261210: preserves a normal signup email and saves a valid profile address", async () => {
  vi.useRealTimers(); const s = setup();
  try {
    await s.auth.register({ email: "review@company.com", name: "Review User", password: "ReviewSecure123!", method: "password" }, s.runtime.getSnapshot().revision, new AbortController().signal);
    const first = await s.store.read(s.scope(), new AbortController().signal);
    expect(first.email).toBe("review@company.com"); const account = s.auth.getAccount(first.userId);
    const input = intent(first); input.draft.email = "contact@company.co.kr";
    await s.store.save(s.scope(), input, new AbortController().signal);
    expect((await s.store.read(s.scope(), new AbortController().signal)).email).toBe("contact@company.co.kr");
    expect(s.auth.getAccount(first.userId)).toEqual(account);
  } finally { s.stop(); }
});
