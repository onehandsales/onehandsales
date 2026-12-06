import { useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useSubscriptionStore } from "../data/subscription-context";
import { SubscriptionEntryContext } from "../model/subscription-entry-context";

// 기능 : 실제 구독 방문·범위 변경을 즉시 차단하되 정상 저장 publish는 같은 수명으로 유지한다.
export function useSubscriptionEntry() {
  const source = useContext(SubscriptionEntryContext); if (!source) throw new Error("Subscription entry source required");
  const location = useLocation(); const { runtime, state: preview } = usePreviewEnvironment(); const { store, state } = useSubscriptionStore();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  const lifetime = useMemo(() => ({ key: location.key, revision: preview.revision, context: state.contextRevision, epoch, controller: new AbortController(), invalidated: false }), [location.key, preview.revision, state.contextRevision, epoch]);
  useEffect(function watchVisit() {
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : 이탈 신호를 요청에 즉시 전달하고 렌더 전 왕복도 새 방문으로 다시 시작한다.
    function invalidate() {
      const changed = source!.getKey() !== lifetime.key || runtime.getSnapshot().revision !== lifetime.revision || store.getSnapshot().contextRevision !== lifetime.context;
      if (changed && !lifetime.controller.signal.aborted) { lifetime.invalidated = true; lifetime.controller.abort(); }
      else if (!changed && lifetime.invalidated) { lifetime.invalidated = false; restart(); }
    }
    const stops = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    // 기능 : StrictMode 재설정과 이탈에서 구독·요청 신호를 정리한다.
    return function dispose() { stops.forEach(stop => stop()); lifetime.controller.abort(); };
  }, [source, runtime, store, lifetime]);
  // 기능 : 오래된 이벤트·완료·예약 초점이 현재 화면에 적용되는 것을 거부한다.
  const isCurrent = useCallback(function isCurrent() { return !lifetime.controller.signal.aborted && source.getKey() === lifetime.key && runtime.getSnapshot().revision === lifetime.revision && store.getSnapshot().contextRevision === lifetime.context; }, [source, runtime, store, lifetime]);
  // 기능 : StrictMode에서 교체된 최신 방문 취소 신호를 반환한다.
  const signal = useCallback(function signal() { return lifetime.controller.signal; }, [lifetime]);
  return useMemo(() => ({ isCurrent, signal, key: `${lifetime.key}:${lifetime.revision}:${lifetime.context}:${epoch}` }), [lifetime, epoch, isCurrent, signal]);
}
