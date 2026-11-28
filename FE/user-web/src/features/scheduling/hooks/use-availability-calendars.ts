import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useSchedulingStore } from "../data/scheduling-context";
// 기능 : 가용성 진입의 캘린더 로딩·오류·늦은 결과를 작성 초안과 분리한다.
export function useAvailabilityCalendars(scope: PreviewScope, connectionId: string) { const { store, state } = useSchedulingStore(); return useQuery({ queryKey: ["scheduling", "availability-calendars", scope.actorId, scope.workspaceId, scope.revision, state.scenario, connectionId], queryFn: ({ signal }) => store.read(scope, signal), gcTime: 0, retry: false }); }
