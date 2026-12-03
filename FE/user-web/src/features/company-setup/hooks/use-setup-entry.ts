import { useCallback, useEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useCompanySetup } from "../data/company-context";

export type SetupEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };

// 기능 : 실제 라우터와 회사 실행 범위의 변경을 즉시 감지해 이전 설문 이벤트와 저장을 차단한다.
export function useSetupEntry(source: SetupEntrySource) {
  const location = useLocation(); const { state, runtime } = usePreviewEnvironment(); const { state: company, store } = useCompanySetup();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  const lifetime = useMemo(() => ({ key: location.key, revision: state.revision, scenario: company.scenario, epoch, controller: new AbortController(), invalidated: false }), [location.key, state.revision, company.scenario, epoch]);
  // 기능 : 같은 방문으로 즉시 돌아와도 이전 요청은 취소한 채 새 조작 수명으로 재연결한다.
  useEffect(function watchEntry() {
    // 이유 : StrictMode 효과 재연결은 방문 변경이 아니며 이전 요청 신호는 되살리지 않는다.
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : 렌더 정리 전에 이력·범위·회사 시나리오 변경을 저장 취소 신호에 반영한다.
    function invalidate() {
      const changed = source.getKey() !== location.key || runtime.getSnapshot().revision !== state.revision || store.getSnapshot().scenario !== company.scenario;
      if (changed && !lifetime.controller.signal.aborted) { lifetime.invalidated = true; lifetime.controller.abort(); }
      else if (!changed && lifetime.invalidated) { lifetime.invalidated = false; restart(); }
    }
    const releases = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    // 기능 : 화면 종료 시 모든 구독과 해당 방문의 진행 요청을 정리한다.
    return function disposeEntry() { releases.forEach(release => release()); lifetime.controller.abort(); };
  }, [source, location.key, state.revision, company.scenario, runtime, store, lifetime]);
  // 기능 : 오래된 이벤트는 React가 아직 화면을 정리하지 않았어도 현재 방문에 적용하지 않는다.
  const isCurrent = useCallback(function isCurrent() { return !lifetime.controller.signal.aborted && source.getKey() === lifetime.key && runtime.getSnapshot().revision === lifetime.revision && store.getSnapshot().scenario === lifetime.scenario; }, [lifetime, source, runtime, store]);
  return useMemo(() => ({ lifetime, isCurrent, key: `${lifetime.key}:${lifetime.revision}:${lifetime.scenario}:${lifetime.epoch}` }), [lifetime, isCurrent]);
}
