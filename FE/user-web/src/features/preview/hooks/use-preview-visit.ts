import { useCallback, useLayoutEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "../data/preview-context";

export type PreviewVisitSource = { getKey(): string; subscribe(listener: () => void): () => void };
export type PreviewVisit = ReturnType<typeof usePreviewVisit>;

// 기능 : 읽기 전용 화면의 실제 방문·실행 범위 변경을 React 정리 전에 무효화한다.
export function usePreviewVisit(source: PreviewVisitSource) {
  const { key } = useLocation(), { runtime, state } = usePreviewEnvironment();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  const lifetime = useMemo(() => ({ key, revision: state.revision, epoch, controller: new AbortController(), invalidated: false }), [key, state.revision, epoch]);
  // 이유 : 하위 Query의 passive 구독보다 먼저 StrictMode의 방문 신호를 재설정한다.
  useLayoutEffect(function watchVisit() {
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : 실제 이탈을 즉시 중단하고 렌더 전 왕복도 별도의 새 방문으로 처리한다.
    function invalidate() {
      const changed = source.getKey() !== lifetime.key || runtime.getSnapshot().revision !== lifetime.revision;
      if (changed && !lifetime.controller.signal.aborted) { lifetime.invalidated = true; lifetime.controller.abort(); }
      else if (!changed && lifetime.invalidated) { lifetime.invalidated = false; restart(); }
    }
    const stops = [source.subscribe(invalidate), runtime.subscribe(invalidate)]; invalidate();
    // 기능 : 구독·진행 읽기와 이전 예약 초점을 방문 종료 시 정리한다.
    return function dispose() { stops.forEach(stop => stop()); lifetime.controller.abort(); };
  }, [source, runtime, lifetime]);
  // 기능 : 현재 실제 이력과 실행 차수에 속하는 제어만 허용한다.
  const isCurrent = useCallback(function isCurrent() { return !lifetime.controller.signal.aborted && source.getKey() === lifetime.key && runtime.getSnapshot().revision === lifetime.revision; }, [source, runtime, lifetime]);
  // 기능 : StrictMode 재설정 이후의 현재 취소 신호를 읽는다.
  const signal = useCallback(function signal() { return lifetime.controller.signal; }, [lifetime]);
  return useMemo(() => ({ key: `${key}:${state.revision}:${epoch}`, isCurrent, signal }), [key, state.revision, epoch, isCurrent, signal]);
}
