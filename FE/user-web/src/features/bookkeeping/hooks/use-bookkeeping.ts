import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
// 기능 : 문맥별 조회를 분리하고 같은 문맥의 버전 재조회 중에만 이전 목록을 읽기 전용으로 유지한다.
export function useBookkeeping() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useBookkeepingStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Bookkeeping workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const query = useQuery({ queryKey: ["bookkeeping", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version], queryFn: ({ signal }) => store.read(scope, signal), placeholderData: keepPreviousData, gcTime: 0, retry: false });
  return { ...query, scope, store, state, editable: preview.session.role === "owner" && !["denied", "empty"].includes(state.scenario) };
}
