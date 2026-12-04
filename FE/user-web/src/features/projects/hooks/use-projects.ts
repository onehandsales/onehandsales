import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useProjectStore } from "../data/project-context";
// 기능 : 같은 범위의 프로젝트 원본을 공유하되 사용하지 않는 연결 제어는 조회를 시작하지 않는다.
export function useProjects(enabled = true) { const { state: preview } = usePreviewEnvironment(); const { store, state } = useProjectStore(); if (!preview.session || !preview.workspaceId) throw new Error("Project workspace required"); const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }; const queryKey = ["projects", scope.actorId, scope.workspaceId, scope.revision, state.version]; const query = useQuery({ queryKey, queryFn: ({ signal }) => store.read(scope, signal), placeholderData: keepPreviousData, gcTime: 0, enabled }); return { ...query, store, state, scope, queryKey }; }
