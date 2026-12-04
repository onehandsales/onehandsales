import { useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useTimeStore } from "../data/time-context";
import { TimeEntryContext, TimePanelContext } from "../model/time-entry-context";

// 기능 : 시간 화면의 방문·범위·팝오버 수명만 무효화하고 저장소의 실행 타이머는 유지한다.
export function useTimeEntry() {
  const source = useContext(TimeEntryContext); if (!source) throw new Error("Time entry source required");
  const parent = useContext(TimePanelContext); const location = useLocation();
  const { runtime, state: preview } = usePreviewEnvironment(); const { store, state } = useTimeStore();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  const lifetime = useMemo(() => ({ key: location.key, revision: preview.revision, context: state.contextRevision, epoch, controller: new AbortController(), invalidated: false }), [location.key, preview.revision, state.contextRevision, epoch]);
  useEffect(function watchVisit() {
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : 실제 이동·범위 변경을 렌더 정리 전에 차단하고 즉시 복귀하면 새 수명으로 재개한다.
    function invalidate() {
      const changed = source!.getKey() !== lifetime.key || runtime.getSnapshot().revision !== lifetime.revision || store.getSnapshot().contextRevision !== lifetime.context;
      if (changed && !lifetime.controller.signal.aborted) { lifetime.invalidated = true; lifetime.controller.abort(); }
      else if (!changed && lifetime.invalidated) { lifetime.invalidated = false; restart(); }
    }
    const stops = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    // 기능 : 화면 요청과 구독을 해제하되 실행 원본의 정지·폐기를 호출하지 않는다.
    return function dispose() { stops.forEach(stop => stop()); lifetime.controller.abort(); };
  }, [source, runtime, store, lifetime]);
  // 기능 : 이전 화면이나 닫힌 팝오버의 이벤트·완료·초점을 거부한다.
  const isCurrent = useCallback(function isCurrent() { return !lifetime.controller.signal.aborted && (!parent || parent.isCurrent()) && source.getKey() === lifetime.key && runtime.getSnapshot().revision === lifetime.revision && store.getSnapshot().contextRevision === lifetime.context; }, [source, runtime, store, lifetime, parent]);
  // 기능 : 방문과 팝오버의 즉시 취소 신호를 요청에 전달한다.
  const signal = useCallback(function signal() { return parent ? AbortSignal.any([lifetime.controller.signal, parent.signal]) : lifetime.controller.signal; }, [lifetime, parent]);
  return useMemo(() => ({ isCurrent, signal, key: `${lifetime.key}:${lifetime.revision}:${lifetime.context}:${epoch}` }), [lifetime, epoch, isCurrent, signal]);
}
