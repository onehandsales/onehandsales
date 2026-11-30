import { useContext, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { DashboardContext } from "../data/dashboard-context";
// 기능 : 사용자·권한·도메인 버전별 읽기를 격리하고 이전 결과를 선택 가능한 상태로 남기지 않는다.
export function useDashboard() {
  const store = useContext(DashboardContext); const { state } = usePreviewEnvironment();
  if (!store || !state.session || !state.workspaceId) throw new Error("Dashboard workspace required");
  const version = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const scope = { actorId: state.session.id, workspaceId: state.workspaceId, revision: state.revision };
  const query = useQuery({ queryKey: ["dashboard", scope.actorId, scope.workspaceId, scope.revision, version], queryFn: ({ signal }) => store.read(scope, signal), retry: false, gcTime: 0 });
  return { ...query, store, version, scope };
}
