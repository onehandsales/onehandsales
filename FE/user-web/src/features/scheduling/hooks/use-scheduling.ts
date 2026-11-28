import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useSchedulingStore } from "../data/scheduling-context";
// 기능 : 예약 조회를 계정·작업공간·시나리오별 캐시로 격리한다.
export function useScheduling(selectedId?: string | null) {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useSchedulingStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Scheduling workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const queryKey = ["scheduling", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version] as const;
  const query = useQuery({ queryKey, queryFn: ({ signal }) => store.read(scope, signal), gcTime: 0, retry: false,
    // 기능 : 같은 실행 범위의 저장 갱신에만 이전 결과를 유지한다.
    placeholderData: function keepScopedData(data, prior) { return queryKey.slice(0, -1).every((value, index) => prior?.queryKey[index] === value) ? data : undefined; },
  });
  // 기능 : 저장 직후 재조회 중에도 편집 재진입은 같은 ID의 최신 원본을 읽는다.
  const selectedType = selectedId && !query.isPending && !query.isError ? store.current(scope, selectedId) : null;
  return { ...query, selectedType, store, state, scope, editable: preview.session.role === "owner" && !["denied", "empty"].includes(state.scenario) };
}
