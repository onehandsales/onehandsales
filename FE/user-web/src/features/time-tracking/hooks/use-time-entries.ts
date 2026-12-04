import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useTimeStore } from "../data/time-context";
// 기능 : 시간 목록·보고서를 현재 계정/작업공간/도메인 버전의 같은 조회로 제공한다.
export function useTimeEntries() { const { state: preview } = usePreviewEnvironment(); const { store, state } = useTimeStore(); if (!preview.session || !preview.workspaceId) throw new Error("Time workspace required"); const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }; const queryKey = ["time-entries", scope.actorId, scope.workspaceId, scope.revision, state.version]; const query = useQuery({ queryKey, queryFn: ({ signal }) => store.read(scope, signal), placeholderData: keepPreviousData, gcTime: 0 }); return { ...query, state, store, queryKey }; }
