import type { PreviewRuntime, PreviewScope } from "@/features/preview";
import type { AuthStore } from "@/features/mock-auth";
import { abortableDelay } from "@/lib/abortable-delay";
import { profileErrors } from "../model/profile-validation";
import type { AccountScenario, Profile, ProfileIntent, ProfileStore } from "../model/profile-types";

// 기능 : 본인 프로필만 사용자 ID로 저장하고 인증·회사·문서 원본에는 쓰지 않는다.
export function createProfileStore(runtime: PreviewRuntime, auth: Pick<AuthStore, "getAccount">): ProfileStore {
  const records = new Map<string, Profile>(); const attempts = new Map<string, ProfileIntent>(); const committed = new Map<string, Profile>();
  const listeners = new Set<() => void>(); let generation = 0; let failed = false; let reset = runtime.getSnapshot().resetGeneration;
  let state = { version: 0, contextRevision: 0, scenario: "normal" as AccountScenario };
  // 기능 : 안정된 저장소 snapshot을 갱신한다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 이전 사용자·권한·작업공간 요청과 타인 프로필 접근을 저장 직전에도 거부한다.
  function guard(scope: PreviewScope, expected: number) {
    const current = runtime.getSnapshot();
    if (generation !== expected || current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Profile context changed", "AbortError");
    if (state.scenario === "denied" || current.scenario === "denied") throw new Error("Your profile is unavailable in this local access scenario.");
    if (state.scenario === "missing") throw new Error("This profile is unavailable in the local missing-data scenario.");
  }
  // 기능 : 기존 가상 계정의 표시만 초기 복사하고 회사별 프로필을 만들지 않는다.
  function saved(scope: PreviewScope): Profile {
    const existing = records.get(scope.actorId); if (existing) return { ...existing };
    const account = auth.getAccount(scope.actorId); const name = account?.name ?? runtime.getSnapshot().session?.name ?? "Preview user";
    const [firstName = "Preview", ...rest] = name.split(" ");
    return { id: `${scope.actorId}:profile`, userId: scope.actorId, revision: 0, firstName, lastName: rest.join(" "), email: account?.email.endsWith(".test") || account?.email.endsWith(".invalid") ? account.email : `${scope.actorId}@example.test`, title: "", photo: null, photoId: null };
  }
  // 기능 : 계정 메뉴는 현재 본인의 저장된 표시값만 읽고 조회 활동을 만들지 않는다.
  function display(scope: PreviewScope) { try { guard(scope, generation); return saved(scope); } catch { return null; } }
  // 기능 : 초안과 구분되는 저장 복사본을 취소 가능한 조회로 반환한다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    const expected = generation; guard(scope, expected); await abortableDelay(state.scenario === "slow" ? 1000 : 90, signal); signal.throwIfAborted(); guard(scope, expected);
    if ((state.scenario === "read-error" || runtime.getSnapshot().scenario === "read-error") && !failed) { failed = true; throw new Error("Unable to load your profile. Retry the same user."); }
    return saved(scope);
  }
  // 기능 : 같은 요청의 필드·파일 의도가 달라지지 않았는지 확인한다.
  function same(a: ProfileIntent, b: ProfileIntent) { return a.profileId === b.profileId && a.revision === b.revision && (Object.keys(a.draft) as (keyof ProfileIntent["draft"])[]).every(key => a.draft[key] === b.draft[key]); }
  // 기능 : 허용된 개인 입력만 고정하고 요청 ID·revision으로 사진 포함 원자 저장을 검증한다.
  async function save(scope: PreviewScope, input: ProfileIntent, signal: AbortSignal) {
    const intent: ProfileIntent = { ...input, draft: { firstName: input.draft.firstName, lastName: input.draft.lastName, email: input.draft.email, title: input.draft.title, photo: input.draft.photo } }; const expected = generation; guard(scope, expected);
    if (!intent.requestId || intent.profileId !== `${scope.actorId}:profile`) throw new Error("Only your own profile can be changed.");
    const errors = profileErrors(intent.draft); if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const key = `${scope.actorId}/${intent.requestId}`; const original = attempts.get(key);
    if (original && !same(original, intent)) throw new Error("Retry must keep the original profile and input.");
    attempts.set(key, intent);
    await abortableDelay(state.scenario === "slow" ? 1000 : 180, signal); signal.throwIfAborted(); guard(scope, expected);
    const done = committed.get(key); if (done) return { ...done };
    const previous = saved(scope); if (previous.revision !== intent.revision) throw new Error("Profile changed. Discard changes to reload the saved revision.");
    if ((state.scenario === "save-error" || runtime.getSnapshot().scenario === "write-error") && !failed) { failed = true; throw new Error("Unable to save your profile. Retry keeps your original input."); }
    const next: Profile = { ...previous, ...intent.draft, firstName: intent.draft.firstName.trim(), lastName: intent.draft.lastName.trim(), email: intent.draft.email.trim(), title: intent.draft.title.trim(), photoId: intent.draft.photo === previous.photo ? previous.photoId : intent.draft.photo ? `${previous.id}:photo:${intent.requestId}` : null };
    if ((Object.keys(intent.draft) as (keyof ProfileIntent["draft"])[]).some(key => next[key] !== previous[key])) next.revision++;
    records.set(scope.actorId, next); committed.set(key, next); publish(); return { ...next };
  }
  // 기능 : 오류·지연 시나리오 변경은 진행 중 요청만 폐기한다.
  function setScenario(scenario: AccountScenario) { generation++; failed = false; state = { ...state, contextRevision: generation, scenario }; publish(); }
  // 기능 : 사용자 전환은 저장값을 보존하고 Reset만 개인 목 데이터를 초기화한다.
  function changed() { generation++; failed = false; const current = runtime.getSnapshot(); if (reset !== current.resetGeneration) { records.clear(); attempts.clear(); committed.clear(); reset = current.resetGeneration; } state = { ...state, contextRevision: generation, scenario: "normal" }; publish(); }
  // 기능 : 앱 수명에만 문맥 변경 구독을 유지한다.
  function connect() { return runtime.subscribe(changed); }
  // 기능 : 개인 표시와 편집기의 변경 구독을 해제 가능하게 등록한다.
  function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
  // 기능 : React가 참조로 비교할 저장소 상태를 반환한다.
  function getSnapshot() { return state; }
  return { connect, subscribe, getSnapshot, setScenario, display, read, save };
}
