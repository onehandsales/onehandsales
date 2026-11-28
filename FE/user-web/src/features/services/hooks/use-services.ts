import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
// 기능 : workspace별 서비스·분류를 한 원본에서 읽고 저장 뒤 재조회한다.
export function useServices() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useServiceStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Service workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const query = useQuery({ queryKey: ["services", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version], queryFn: ({ signal }) => store.read(scope, signal), placeholderData: keepPreviousData, gcTime: 0, retry: false });
  return { ...query, store, state, scope, editable: preview.session.role === "owner" && state.scenario !== "denied" };
}
