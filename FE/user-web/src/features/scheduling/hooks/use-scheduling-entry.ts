import { useCallback, useContext, useEffect, useMemo, useReducer, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { SchedulingEntryContext } from "../model/scheduling-entry-context";
import { SchedulingContext } from "../data/scheduling-context";

// 기능 : 예약 방문의 이벤트·조회·초점을 실제 라우터와 사용자 범위 수명에 연결한다.
export function useSchedulingEntry() {
  const source = useContext(SchedulingEntryContext);
  if (!source) throw new Error("Scheduling entry source required");
  const store = useContext(SchedulingContext); if (!store) throw new Error("Scheduling provider required");
  // 기능 : 정상 저장 publish와 외부 범위 변경의 세대를 구분한다.
  const getContextKey = useCallback(() => store.getSnapshot().contextRevision, [store]);
  const context = useSyncExternalStore(store.subscribe, getContextKey);
  const location = useLocation(); const { runtime, state } = usePreviewEnvironment();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  const lifetime = useMemo(() => ({ key: location.key, revision: state.revision, context, epoch, controller: new AbortController(), invalidated: false }), [location.key, state.revision, context, epoch]);
  useEffect(function watchSchedulingVisit() {
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : React 정리 전에 이전 방문을 취소하고 즉시 되돌아온 방문은 새 수명으로 연다.
    function invalidate() {
      const changed = source!.getKey() !== lifetime.key || runtime.getSnapshot().revision !== lifetime.revision || store!.getSnapshot().contextRevision !== lifetime.context;
      if (changed && !lifetime.controller.signal.aborted) { lifetime.invalidated = true; lifetime.controller.abort(); }
      else if (!changed && lifetime.invalidated) { lifetime.invalidated = false; restart(); }
    }
    const releases = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    // 기능 : 구독과 진행 조회를 해제하되 StrictMode의 다음 정상 구독을 허용한다.
    return function dispose() { releases.forEach(release => release()); lifetime.controller.abort(); };
  }, [source, runtime, store, lifetime, getContextKey]);
  // 기능 : 렌더 이후 바뀐 방문이나 범위의 오래된 이벤트를 거부한다.
  const isCurrent = useCallback(function isCurrent() {
    return !lifetime.controller.signal.aborted && source.getKey() === lifetime.key && runtime.getSnapshot().revision === lifetime.revision && getContextKey() === lifetime.context;
  }, [source, runtime, lifetime, getContextKey]);
  return useMemo(() => ({ source, lifetime, isCurrent, key: `${lifetime.key}:${lifetime.revision}:${lifetime.context}:${lifetime.epoch}` }), [source, lifetime, isCurrent]);
}
