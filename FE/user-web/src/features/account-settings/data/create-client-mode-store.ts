import { PreviewError, type PreviewRuntime, type PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import type { ClientModeRecord, ClientModeScenario, ClientModeStore } from "../model/client-mode-types";

// 기능 : 본인의 Contractor 관찰 표본만 조회하며 계정 모드·권한·구독에는 쓰지 않는다.
export function createClientModeStore(runtime: PreviewRuntime): ClientModeStore {
  let state = { version: 0, scenario: "normal" as ClientModeScenario }, generation = 0, failed = false;
  const listeners = new Set<() => void>();
  // 기능 : 시나리오와 접근 문맥의 변경만 구독자에게 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 현재 본인·작업공간·접근 차수와 조회 대상 ID를 함께 검증한다.
  function guard(scope: PreviewScope, accountId: string, expected: number) {
    const current = runtime.getSnapshot();
    if (!current.session || current.session.id !== scope.actorId || current.workspaceId !== scope.workspaceId || current.revision !== scope.revision || expected !== generation) throw new DOMException("Client Mode context changed", "AbortError");
    if (accountId !== scope.actorId || current.scenario === "denied" || state.scenario === "denied") throw new PreviewError("denied", "Client Mode is unavailable for this account or access scenario.");
    if (state.scenario === "missing") throw new PreviewError("missing", "Client Mode is unavailable in this local missing-data scenario.");
  }
  // 기능 : 실패 재시도는 같은 본인을 읽고 취소·문맥 변경 뒤 늦은 표본을 반환하지 않는다.
  async function read(scope: PreviewScope, accountId: string, signal: AbortSignal): Promise<ClientModeRecord> {
    const expected = generation; guard(scope, accountId, expected); signal.throwIfAborted();
    await abortableDelay(state.scenario === "slow" || runtime.getSnapshot().scenario === "slow" ? 1000 : 100, signal);
    signal.throwIfAborted(); guard(scope, accountId, expected);
    if ((state.scenario === "read-error" || runtime.getSnapshot().scenario === "read-error") && !failed) { failed = true; throw new PreviewError("read", "Unable to load Client Mode. Retry the same account."); }
    return { id: `${accountId}:client-mode`, accountId, mode: "contractor" };
  }
  // 기능 : 목 시나리오 변경은 이전 조회만 무효화하며 업무 데이터는 변경하지 않는다.
  function setScenario(scenario: ClientModeScenario) { if (scenario === state.scenario) return; generation++; failed = false; state = { ...state, scenario }; publish(); }
  // 기능 : 세션·권한·Reset 변경 뒤 지난 조회 결과와 오류 시나리오를 폐기한다.
  function changed() { generation++; failed = false; state = { ...state, scenario: "normal" }; publish(); }
  // 기능 : 앱 수명에 문맥 변경 구독을 연결한다.
  function connect() { return runtime.subscribe(changed); }
  // 기능 : 읽기 전용 모드 조회의 변경 알림을 해제 가능하게 등록한다.
  function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
  // 기능 : React가 비교할 안정된 시나리오 스냅샷을 반환한다.
  function getSnapshot() { return state; }
  return { connect, subscribe, getSnapshot, setScenario, read };
}
