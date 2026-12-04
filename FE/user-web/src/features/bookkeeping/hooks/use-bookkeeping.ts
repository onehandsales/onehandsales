import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
// 기능 : 문맥별 조회를 분리하고 같은 문맥의 버전 재조회 중에만 이전 목록을 읽기 전용으로 유지한다.
export function useBookkeeping() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useBookkeepingStore(); const entry = useBookkeepingEntry(); const client = useQueryClient();
  if (!preview.session || !preview.workspaceId) throw new Error("Bookkeeping workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const key = ["bookkeeping", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, signal), placeholderData: keepPreviousData, gcTime: 0, retry: false });
  // 기능 : 실제 실패한 동일 조회만 재시도하고 이동·복구·새 요청 뒤의 이전 Retry를 거부한다.
  function retry() { const current = client.getQueryState(key); if (!entry.isCurrent() || store.getSnapshot().version !== state.version || !query.error || current?.error !== query.error || current.fetchStatus !== "idle") return; return query.refetch(); }
  return { ...query, retry, entry, scope, store, state, editable: preview.session.role === "owner" && !["denied", "empty"].includes(state.scenario) };
}
