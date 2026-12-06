import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useSchedulingStore } from "../data/scheduling-context";
import { useSchedulingEntry } from "./use-scheduling-entry";
// 기능 : 예약 조회의 현재 버전·방문과 열린 초안을 분리하고 실제 실패 조회만 재시도한다.
export function useScheduling(selectedId?: string | null) {
  const { state: preview, runtime } = usePreviewEnvironment(); const { store, state } = useSchedulingStore();
  const entry = useSchedulingEntry(); const client = useQueryClient();
  if (!preview.session || !preview.workspaceId) throw new Error("Scheduling workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const queryKey = ["scheduling", scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, state.version, entry.key];
  // 기능 : 공유 조회는 모달 구독 정리와 분리하고 실제 방문·외부 범위 변경에만 취소한다.
  async function read(signal: AbortSignal) {
    const controller = new AbortController();
    // 기능 : 정상 저장 알림은 새 조회에 맡기고 이전 외부 문맥만 폐기한다.
    function invalidate() { if (entry.source.getKey() !== entry.lifetime.key || runtime.getSnapshot().revision !== scope.revision || store.getSnapshot().contextRevision !== state.contextRevision) controller.abort(); }
    const stops = [entry.source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    try { return await store.read(scope, AbortSignal.any([signal, controller.signal])); } finally { stops.forEach(stop => stop()); }
  }
  const query = useQuery({ queryKey, queryFn: ({ signal }) => read(signal), gcTime: 0, retry: false, refetchOnMount: false,
    placeholderData: (data, prior) => queryKey.slice(0, 5).every((value, index) => prior?.queryKey[index] === value) ? data : undefined });
  const retained = useRef<{ key: string; data: NonNullable<typeof query.data> } | null>(null);
  const [preparedAt, setPreparedAt] = useState<string | null>(null);
  // 기능 : 현재 방문의 첫 조회 후에만 초안을 열고 정상 재조회 중에는 같은 초안을 보존한다.
  useEffect(function prepareVisit() { if (query.isSuccess && !query.isPlaceholderData && !query.isFetching && entry.isCurrent()) { retained.current = { key: entry.key, data: query.data }; setPreparedAt(entry.key); } }, [query.isSuccess, query.isPlaceholderData, query.isFetching, query.data, entry]);
  // 기능 : 원본 버전·조회 완료 시각과 실제 방문이 같은 제어만 허용한다.
  function isCurrent() { const current = client.getQueryState(queryKey); return entry.isCurrent() && store.getSnapshot() === state && current?.fetchStatus === "idle" && current.data === query.data && current.error === query.error && current.dataUpdatedAt === query.dataUpdatedAt && current.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 회복한 조회나 새 방문에서 보관한 Retry는 실행하지 않는다.
  function retry() { if (query.isError && isCurrent()) return query.refetch(); }
  const data = query.data ?? (retained.current?.key === entry.key ? retained.current.data : undefined);
  const ready = query.isSuccess && !query.isPlaceholderData && !query.isFetching;
  const selectedType = ready ? data?.eventTypes.find(row => row.id === selectedId) ?? null : null;
  return { ...query, data, selectedType, store, state, scope, entry, ready, prepared: preparedAt === entry.key, isCurrent, retry, editable: preview.session.role === "owner" && !["denied", "empty"].includes(state.scenario) };
}
