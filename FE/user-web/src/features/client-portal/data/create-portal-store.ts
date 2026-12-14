import { PortalError } from "../model/portal-types";
import type { PreviewRuntime } from "@/features/preview";
import type { PreviewScope } from "@/features/preview";
import type { CompanyStore } from "@/features/company-setup";
import { abortableDelay } from "@/lib/abortable-delay";
import type { PortalIntent, PortalScenario, PortalSettings, PortalStore } from "../model/portal-types";

// 기능 : 관리자 설정만 작업공간별 메모리에 저장하며 고객·문서·인증 상태에는 쓰지 않는다.
export function createPortalStore(runtime: PreviewRuntime, company: Pick<CompanyStore, "readSettings" | "subscribe">): PortalStore {
  const records = new Map<string, PortalSettings>();
  const committed = new Map<string, { intent: PortalIntent; value: PortalSettings }>();
  const attempts = new Map<string, PortalIntent>();
  const listeners = new Set<() => void>();
  let state = { version: 0, contextRevision: 0, brandVersion: 0, scenario: "normal" as PortalScenario };
  let generation = 0; let failed = false; let reset = runtime.getSnapshot().resetGeneration;
  // 기능 : 파일 Blob은 불변 참조로 보존하고 설정 객체의 외부 직접 변경을 막는다.
  function copy(value: PortalSettings): PortalSettings { return { ...value, header: value.header ? { ...value.header } : null }; }
  // 기능 : 저장된 객체와 구분되는 읽기 복사본을 만들고 고정 초기 설정 ID를 사용한다.
  function saved(workspaceId: string) { return copy(records.get(workspaceId) ?? { id: `${workspaceId}:portal-settings`, workspaceId, revision: 0, enabled: false, bonsaiBranding: true, header: null }); }
  // 기능 : 구독자에게 안정된 snapshot 변경을 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 요청의 계정·작업공간·권한과 실행 세대를 저장 직전에도 재검증한다.
  function guard(scope: PreviewScope, expected: number, write = false) {
    const current = runtime.getSnapshot();
    if (expected !== generation || current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Portal context changed", "AbortError");
    if (state.scenario === "denied" || current.scenario === "denied" || (write && current.session?.role !== "owner")) throw new PortalError("denied", "You do not have permission to view portal settings.");
    if (state.scenario === "missing") throw new PortalError("missing", "Portal settings were not found.");
  }
  // 기능 : 시나리오 변경은 이전 요청을 폐기하되 저장된 설정을 덮어쓰지 않는다.
  function setScenario(scenario: PortalScenario) { generation++; failed = false; state = { ...state, contextRevision: state.contextRevision + 1, scenario }; publish(); }
  // 기능 : 현재 포털 설정과 회사의 지원된 브랜드 필드만 조합해 읽는다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    const expected = generation; guard(scope, expected);
    await abortableDelay(state.scenario === "slow" ? 1200 : 90, signal); signal.throwIfAborted(); guard(scope, expected);
    if (state.scenario === "read-error" && !failed) { failed = true; throw new PortalError("read", "Unable to load portal settings. Retry the same workspace."); }
    const brand = await company.readSettings(scope, signal); signal.throwIfAborted(); guard(scope, expected);
    return { settings: saved(scope.workspaceId), brand: { companyId: brand.id, revision: brand.brandingRevision, logo: brand.logo, color: brand.branding.color, font: brand.branding.font } };
  }
  // 기능 : 같은 요청 ID에 다른 값이 실리지 않았는지 비교한다.
  function sameIntent(a: PortalIntent, b: PortalIntent) {
    return a.settingsId === b.settingsId && a.revision === b.revision && JSON.stringify(Object.keys(a.patch)) === JSON.stringify(Object.keys(b.patch)) && Object.keys(a.patch).every(key => a.patch[key as keyof typeof a.patch] === b.patch[key as keyof typeof b.patch]);
  }
  // 기능 : 고정된 변경 의도를 한 번만 저장하고 다른 필드·회사 원본·문서 snapshot을 보존한다.
  async function save(scope: PreviewScope, input: PortalIntent, signal: AbortSignal) {
    const intent = { ...input, patch: { ...input.patch } }; const expected = generation; guard(scope, expected, true);
    const key = `${scope.workspaceId}/${scope.actorId}/${intent.requestId}`;
    const original = attempts.get(key);
    if (original && !sameIntent(original, intent)) throw new PortalError("intent", "This request already contains different settings. Keep the original retry or start a new request.");
    attempts.set(key, intent);
    await abortableDelay(state.scenario === "slow" ? 1200 : 180, signal); signal.throwIfAborted(); guard(scope, expected, true);
    const done = committed.get(key);
    if (done) { if (!sameIntent(done.intent, intent)) throw new PortalError("intent", "This request already saved different settings."); return copy(done.value); }
    const value = saved(scope.workspaceId);
    if (!intent.requestId || value.id !== intent.settingsId || value.revision !== intent.revision) throw new PortalError("changed", "Saved portal settings changed. Reload before changing them.");
    if (Object.keys(intent.patch).length !== 1) throw new PortalError("invalid", "Change one portal setting at a time.");
    const patch = intent.patch;
    if ("enabled" in patch ? typeof patch.enabled !== "boolean" : "bonsaiBranding" in patch ? typeof patch.bonsaiBranding !== "boolean" : !("header" in patch) || (patch.header !== null && (!(patch.header instanceof File) || !["image/png", "image/jpeg", "image/webp"].includes(patch.header.type) || !patch.header.size || patch.header.size > 2 * 1024 * 1024))) throw new PortalError("invalid", "Invalid portal setting.");
    if (state.scenario === "save-error" && !failed) { failed = true; throw new PortalError("save", "Unable to save portal settings. Retry keeps the original change."); }
    const next = { ...value };
    if ("enabled" in patch) next.enabled = patch.enabled;
    else if ("bonsaiBranding" in patch) next.bonsaiBranding = patch.bonsaiBranding;
    else if (patch.header !== value.header?.file) next.header = patch.header ? { id: `${value.id}:header:${intent.requestId}`, file: patch.header } : null;
    if (next.enabled !== value.enabled || next.bonsaiBranding !== value.bonsaiBranding || next.header !== value.header) next.revision++;
    records.set(scope.workspaceId, next); committed.set(key, { intent, value: copy(next) }); publish(); return copy(next);
  }
  // 기능 : 로그아웃은 초안/요청만 끝내고 Reset은 저장값도 초기화한다.
  function onScope() { const current = runtime.getSnapshot(); generation++; failed = false; state = { ...state, contextRevision: state.contextRevision + 1, scenario: "normal" }; if (reset !== current.resetGeneration) { records.clear(); committed.clear(); attempts.clear(); reset = current.resetGeneration; } publish(); }
  // 기능 : 회사 브랜드 변경은 재조회 신호만 보내고 저장된 포털 헤더는 변경하지 않는다.
  function onBrand() { state = { ...state, brandVersion: state.brandVersion + 1 }; publish(); }
  // 기능 : 저장소 구독을 앱 수명에서만 유지한다.
  function connect() { const a = runtime.subscribe(onScope); const b = company.subscribe(onBrand); return function disconnect() { a(); b(); }; }
  // 기능 : 저장소 변경 리스너를 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function unsubscribe() { listeners.delete(listener); }; }
  // 기능 : React에 안정된 현재 snapshot을 제공한다.
  function getSnapshot() { return state; }
  return { subscribe, getSnapshot, connect, read, save, setScenario };
}
