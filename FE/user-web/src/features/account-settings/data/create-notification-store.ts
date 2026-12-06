import type { PreviewRuntime, PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import type { AccountScenario } from "../model/profile-types";
import { notificationDraft, notificationError, type NotificationIntent, type NotificationSettings, type NotificationStore, type DesktopPermission } from "../model/notification-types";
// 기능 : 개인 알림 선호와 브라우저 단위 모의 권한을 분리하고 외부 전달을 실행하지 않는다.
export function createNotificationStore(runtime: PreviewRuntime): NotificationStore {
  const records = new Map<string, NotificationSettings>(), attempts = new Map<string, NotificationIntent>(), committed = new Map<string, NotificationSettings>();
  const listeners = new Set<() => void>();
  let generation = 0, failed = false, reset = runtime.getSnapshot().resetGeneration;
  let state = { version: 0, contextRevision: 0, scenario: "normal" as AccountScenario, desktop: "default" as DesktopPermission };
  // 기능 : 구독자에게 안정된 참조로 목 상태 변화를 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 사용자·권한·작업공간·시나리오가 바뀐 늦은 요청을 거부한다.
  function guard(scope: PreviewScope, expected = generation) {
    const current = runtime.getSnapshot();
    if (expected !== generation || current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Notification context changed", "AbortError");
    if (state.scenario === "denied" || current.scenario === "denied") throw new Error("Your notification settings are unavailable in this local access scenario.");
    if (state.scenario === "missing") throw new Error("Notification settings are unavailable in the local missing-data scenario.");
  }
  // 기능 : 관찰 표본의 다섯 선택·360을 사용자별 초기 목 값으로만 제공한다.
  function saved(scope: PreviewScope): NotificationSettings { return { ...(records.get(scope.actorId) ?? { id: `${scope.actorId}:notification-settings`, userId: scope.actorId, revision: 0, app: true, articles: true, features: true, subscription: true, tasks: true, timerMinutes: 360 }) }; }
  // 기능 : 취소·충돌 복구는 현재 본인의 저장 복사본만 읽는다.
  function display(scope: PreviewScope) { try { guard(scope); return saved(scope); } catch { return null; } }
  // 기능 : 실제 저장 ID·값만 취소 가능한 조회로 반환한다.
  async function read(scope: PreviewScope, signal: AbortSignal) { const expected = generation; guard(scope, expected); await abortableDelay(state.scenario === "slow" ? 1000 : 90, signal); signal.throwIfAborted(); guard(scope, expected);
    if ((state.scenario === "read-error" || runtime.getSnapshot().scenario === "read-error") && !failed) { failed = true; throw new Error("Unable to load notification settings. Retry the same user."); } return saved(scope);
  }
  // 기능 : 허용된 다섯 선호·타이머만 고정하여 저장 메타데이터와 분리해 원자 저장한다.
  async function save(scope: PreviewScope, input: NotificationIntent, signal: AbortSignal) {
    const expected = generation, intent: NotificationIntent = { ...input, draft: { app: input.draft.app, articles: input.draft.articles, features: input.draft.features, subscription: input.draft.subscription, tasks: input.draft.tasks, timerMinutes: input.draft.timerMinutes } }; guard(scope, expected);
    if (!intent.requestId || intent.settingsId !== `${scope.actorId}:notification-settings`) throw new Error("Only your own notification settings can be changed.");
    const error = notificationError(intent.draft); if (error) throw new Error(error);
    const key = `${scope.actorId}/${intent.requestId}`, original = attempts.get(key);
    if (original && (original.settingsId !== intent.settingsId || original.revision !== intent.revision || (Object.keys(original.draft) as (keyof NotificationIntent["draft"])[]).some(field => original.draft[field] !== intent.draft[field]))) throw new Error("Retry must keep the original notification input.");
    attempts.set(key, intent); await abortableDelay(state.scenario === "slow" ? 1000 : 180, signal); signal.throwIfAborted(); guard(scope, expected);
    const done = committed.get(key); if (done) return { ...done };
    const previous = saved(scope); if (previous.revision !== intent.revision) throw new Error("Notification settings changed. Reload the saved revision.");
    if ((state.scenario === "save-error" || runtime.getSnapshot().scenario === "write-error") && !failed) { failed = true; throw new Error("Unable to save notifications. Retry keeps your original input."); }
    const next = { ...previous, ...intent.draft, timerMinutes: Number(intent.draft.timerMinutes) };
    const priorDraft = notificationDraft(previous), nextDraft = notificationDraft(next);
    if ((Object.keys(priorDraft) as (keyof NotificationIntent["draft"])[]).some(field => priorDraft[field] !== nextDraft[field])) next.revision++;
    records.set(scope.actorId, next); committed.set(key, next); publish(); return { ...next };
  }
  // 기능 : 브라우저 시뮬레이션만 갱신하며 개인 선호·타이머·실제 권한 API는 변경하지 않는다.
  function setDesktop(scope: PreviewScope, value: DesktopPermission) { guard(scope); if (!["default", "granted", "denied", "unsupported"].includes(value)) throw new Error("Invalid simulated permission."); state = { ...state, desktop: value }; publish(); }
  // 기능 : 시나리오 변경은 요청과 과거 안내만 폐기하고 저장값을 보존한다.
  function setScenario(scenario: AccountScenario) { generation++; failed = false; state = { ...state, contextRevision: generation, scenario }; publish(); }
  // 기능 : 사용자 전환은 개인 저장값을 보존하고 Reset만 사용자/브라우저 목 데이터를 초기화한다.
  function changed() { generation++; failed = false; const current = runtime.getSnapshot(); if (reset !== current.resetGeneration) { records.clear(); attempts.clear(); committed.clear(); state = { ...state, desktop: "default" }; reset = current.resetGeneration; } state = { ...state, contextRevision: generation, scenario: "normal" }; publish(); }
  // 기능 : 실행 문맥 수명에 변경 구독을 연결한다.
  function connect() { return runtime.subscribe(changed); }
  // 기능 : React 외부 저장소 구독을 해제 가능하게 등록한다.
  function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
  // 기능 : 개인 설정·브라우저 모의 상태의 변경 참조를 반환한다.
  function getSnapshot() { return state; }
  return { connect, subscribe, getSnapshot, setScenario, setDesktop, display, read, save };
}
