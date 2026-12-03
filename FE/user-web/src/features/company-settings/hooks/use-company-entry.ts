import { useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useCompanySetup } from "@/features/company-setup";
import { CompanyEntryContext } from "../model/company-entry-context";

// 기능 : 회사 편집 방문과 실행 범위가 바뀌는 즉시 이전 이벤트와 비동기 처리를 무효화한다.
export function useCompanyEntry() {
  const source = useContext(CompanyEntryContext);
  if (!source) throw new Error("Company entry source is required.");
  const location = useLocation();
  const { state: preview, runtime } = usePreviewEnvironment();
  const { state, store } = useCompanySetup();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  const lifetime = useMemo(() => ({ key: location.key, revision: preview.revision, scenario: state.settingsScenario, epoch, controller: new AbortController(), invalidated: false }), [location.key, preview.revision, state.settingsScenario, epoch]);
  // 기능 : React 정리 이전의 라우터·사용자·시나리오 변경도 요청 취소 신호에 반영한다.
  useEffect(function watchEntry() {
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : 떠난 방문은 폐기하고 즉시 같은 방문으로 돌아온 경우 새 실행 수명을 시작한다.
    function invalidate() {
      const changed = source!.getKey() !== lifetime.key || runtime.getSnapshot().revision !== lifetime.revision || store.getSnapshot().settingsScenario !== lifetime.scenario;
      if (changed && !lifetime.controller.signal.aborted) { lifetime.invalidated = true; lifetime.controller.abort(); }
      else if (!changed && lifetime.invalidated) { lifetime.invalidated = false; restart(); }
    }
    const releases = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    // 기능 : 방문을 구독하던 모든 처리와 진행 신호를 화면 종료 시 정리한다.
    return function disposeEntry() { releases.forEach(release => release()); lifetime.controller.abort(); };
  }, [source, runtime, store, lifetime]);
  // 기능 : 오래된 렌더의 조작이 현재 방문의 초안이나 저장에 적용되는 것을 차단한다.
  const isCurrent = useCallback(function isCurrent() { return !lifetime.controller.signal.aborted && source.getKey() === lifetime.key && runtime.getSnapshot().revision === lifetime.revision && store.getSnapshot().settingsScenario === lifetime.scenario; }, [source, runtime, store, lifetime]);
  return useMemo(() => ({ lifetime, isCurrent, key: `${lifetime.key}:${lifetime.revision}:${lifetime.scenario}:${lifetime.epoch}` }), [lifetime, isCurrent]);
}
