import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useContractStore } from "../data/contract-context";
// 기능 : 계약 조회를 현재 사용자·workspace·시나리오와 연결 원본 버전에 한정한다.
export function useContracts() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useContractStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Contract workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const queryKey = ["contracts", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => store.read(scope, signal),
    // 기능 : 같은 조회 문맥의 버전 갱신에만 이전 결과를 유지하고 시나리오·접근 범위 변경에서는 폐기한다.
    placeholderData: function keepScopedData(data, previousQuery) {
      return queryKey.slice(0, -1).every((value, index) => previousQuery?.queryKey[index] === value) ? data : undefined;
    },
    gcTime: 0,
    retry: false,
  });
  return { ...query, store, state, scope, editable: preview.session.role === "owner" && state.scenario !== "denied" && state.scenario !== "empty" };
}
