import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useFormStore } from "../data/form-context";
// 기능 : 폼 조회 결과와 이전 값을 현재 계정·작업공간·시나리오 안으로 한정한다.
export function useForms() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useFormStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Form workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const queryKey = ["forms", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version] as const;
  const query = useQuery({ queryKey, queryFn: ({ signal }) => store.read(scope, signal), gcTime: 0, retry: false,
    // 기능 : 같은 문맥의 저장 버전 갱신만 이전 결과를 유지한다.
    placeholderData: function keepScopedData(data, previousQuery) { return queryKey.slice(0, -1).every((value, index) => previousQuery?.queryKey[index] === value) ? data : undefined; },
  });
  return { ...query, store, state, scope, editable: preview.session.role === "owner" && state.scenario !== "denied" && state.scenario !== "empty" };
}
