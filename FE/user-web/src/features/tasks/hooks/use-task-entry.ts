import { useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useTaskStore } from "../data/task-context";
import { TaskEntryContext, TaskPanelLifetime } from "../model/task-entry-context";

// 기능 : 작업 방문과 실행 범위를 구독해 이전 이벤트·요청·초점을 동기적으로 무효화한다.
export function useTaskEntry() {
  const source = useContext(TaskEntryContext); if (!source) throw new Error("Task entry source required");
  const parent = useContext(TaskPanelLifetime);
  const location = useLocation(); const { runtime, state: preview } = usePreviewEnvironment(); const { store, state } = useTaskStore();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  const lifetime = useMemo(() => ({ key: location.key, revision: preview.revision, context: state.contextRevision, epoch, controller: new AbortController(), invalidated: false }), [location.key, preview.revision, state.contextRevision, epoch]);
  useEffect(function watchVisit() {
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : 이동 직후 요청을 취소하고 즉시 돌아온 방문은 새로운 실행 수명으로 재개한다.
    function invalidate() {
      const changed = source!.getKey() !== lifetime.key || runtime.getSnapshot().revision !== lifetime.revision || store.getSnapshot().contextRevision !== lifetime.context;
      if (changed && !lifetime.controller.signal.aborted) { lifetime.invalidated = true; lifetime.controller.abort(); }
      else if (!changed && lifetime.invalidated) { lifetime.invalidated = false; restart(); }
    }
    const stops = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    // 기능 : 방문 종료 시 구독과 진행 중 요청을 정리한다.
    return function dispose() { stops.forEach(stop => stop()); lifetime.controller.abort(); };
  }, [source, runtime, store, lifetime]);
  // 기능 : 오래된 렌더와 닫힌 패널의 이벤트를 저장 전에도 거부한다.
  const isCurrent = useCallback(function isCurrent() { return !lifetime.controller.signal.aborted && (!parent || parent.isCurrent()) && source.getKey() === lifetime.key && runtime.getSnapshot().revision === lifetime.revision && store.getSnapshot().contextRevision === lifetime.context; }, [source, runtime, store, lifetime, parent]);
  // 기능 : 요청 생성 시 StrictMode에서 복구된 현재 신호와 부모 패널 수명을 결합한다.
  const signal = useCallback(function signal() { return parent ? AbortSignal.any([lifetime.controller.signal, parent.signal]) : lifetime.controller.signal; }, [lifetime, parent]);
  return useMemo(() => ({ lifetime, isCurrent, signal, key: `${lifetime.key}:${lifetime.revision}:${lifetime.context}:${epoch}` }), [lifetime, isCurrent, signal, epoch]);
}
