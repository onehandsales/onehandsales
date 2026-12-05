import { useContext, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { DashboardContext } from "../data/dashboard-context";
import { DashboardEntryContext } from "../model/dashboard-entry-context";
import { useDashboardEntry } from "./use-dashboard-entry";
// 기능 : 사용자·권한·도메인 버전별 읽기를 격리하고 이전 결과를 선택 가능한 상태로 남기지 않는다.
export function useDashboard() {
  const store = useContext(DashboardContext); const { state, runtime } = usePreviewEnvironment(); const source = useContext(DashboardEntryContext);
  if (!source || !store || !state.session || !state.workspaceId) throw new Error("Dashboard workspace required");
  const entry = useDashboardEntry(), client = useQueryClient();
  const version = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const scope = { actorId: state.session.id, workspaceId: state.workspaceId, revision: state.revision };
  const key = ["dashboard", scope.actorId, scope.workspaceId, scope.revision, version, entry.key];
  // 기능 : 공유 조회의 취소는 개별 영역 마운트와 분리하고 실제 방문·접근 변경에만 연결한다.
  async function read(signal: AbortSignal) {
    const controller = new AbortController();
    // 기능 : React 정리 전에 이탈 신호를 전달하되 정상 업무 publish는 읽기를 임의 취소하지 않는다.
    function invalidate() { if (source!.getKey() !== entry.lifetime.key || runtime.getSnapshot().revision !== scope.revision || store!.getContextKey() !== entry.lifetime.context) controller.abort(); }
    const stops = [source!.subscribe(invalidate), runtime.subscribe(invalidate), store!.subscribe(invalidate)]; invalidate();
    try { return await store!.read(scope, AbortSignal.any([signal, controller.signal])); } finally { stops.forEach(stop => stop()); }
  }
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => read(signal), retry: false, refetchOnMount: false, gcTime: 0 });
  // 기능 : 방문·원본 버전·실제 조회 상태를 확인해 이전 행 제어를 즉시 차단한다.
  function isCurrent() { const current = client.getQueryState(key); return entry.isCurrent() && store!.getSnapshot() === version && current?.fetchStatus === "idle" && current.data === query.data && current.error === query.error && current.dataUpdatedAt === query.dataUpdatedAt && current.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 현재 실패 객체만 한 번 재조회하고 복구·이동 후 이전 Retry를 거부한다.
  function retry() { if (!isCurrent() || !(query.error || query.data?.errors.length)) return; return query.refetch(); }
  return { ...query, store, version, scope, entry, isCurrent, retry };
}
