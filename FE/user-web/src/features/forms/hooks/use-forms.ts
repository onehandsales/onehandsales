import { useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { FormEntryContext } from "../model/form-entry-context";
import { useFormEntry } from "./use-form-entry";

// 기능 : 폼 읽기를 버전별로 격리하고 이전 조회의 편집·Retry를 차단한다.
export function useForms() {
  const { state: preview, runtime } = usePreviewEnvironment(); const { store, state } = useFormStore();
  const source = useContext(FormEntryContext); const entry = useFormEntry(); const client = useQueryClient();
  if (!source || !preview.session || !preview.workspaceId) throw new Error("Form workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const status = useRef<HTMLDivElement>(null); const location = useLocation();
  const params = new URLSearchParams(location.search);
  // 이유 : 상세를 닫는 동안 같은 폼의 응답 목록을 읽기 전용으로 유지해 행 복귀 초점 요청을 보존한다.
  const responseKey = params.get("formView") === "responses" ? JSON.stringify([scope.actorId,scope.workspaceId,scope.revision,state.contextRevision,location.pathname]) : null;
  const key = ["forms", scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, state.version, entry.key];
  // 기능 : 조회는 개별 모달 수명과 분리하고 외부 범위 변경에만 즉시 취소한다.
  async function read(signal: AbortSignal) {
    const controller = new AbortController();
    // 기능 : 같은 범위의 정상 저장 알림은 다음 조회 버전에 맡긴다.
    function invalidate() { if (source!.getKey() !== entry.lifetime.key || runtime.getSnapshot().revision !== scope.revision || store.getSnapshot().contextRevision !== state.contextRevision) controller.abort(); }
    const stops = [source!.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    try { return await store.read(scope, AbortSignal.any([signal, controller.signal])); } finally { stops.forEach(stop => stop()); }
  }
  const query = useQuery({ queryKey: key, queryFn: ({signal}) => read(signal), placeholderData: (data, previous) => key.slice(0, 5).every((value, index) => previous?.queryKey[index] === value) ? data : undefined, gcTime: 0, retry: false, refetchOnMount: false });
  const retained = useRef<{key: string; responseKey: string | null; data: NonNullable<typeof query.data>} | null>(null);
  // 기능 : 같은 방문 초안과 같은 범위·폼의 확인된 응답 목록을 조회 실패에도 읽기 전용으로 유지한다.
  useEffect(function retainCurrentData() { if (query.isSuccess && !query.isPlaceholderData && !query.isFetching && entry.isCurrent()) retained.current = {key:entry.key, responseKey, data:query.data}; }, [query.isSuccess, query.isPlaceholderData, query.isFetching, query.data, entry, responseKey]);
  const [preparedAt, setPreparedAt] = useState<string | null>(null);
  // 기능 : 새 객체 편집은 현재 방문의 첫 조회 후 열고 정상 publish 중 열린 초안은 유지한다.
  useEffect(function prepareCurrentVisit() { if (query.isSuccess && !query.isPlaceholderData && !query.isFetching && entry.isCurrent()) setPreparedAt(entry.key); }, [query.isSuccess, query.isPlaceholderData, query.isFetching, entry]);
  // 기능 : 현재 원본 버전·조회 결과·실제 방문이 일치하는 제어만 허용한다.
  function isCurrent() { const current = client.getQueryState(key); return entry.isCurrent() && store.getSnapshot() === state && current?.fetchStatus === 'idle' && current.data === query.data && current.error === query.error && current.dataUpdatedAt === query.dataUpdatedAt && current.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 실제 실패 객체의 Retry만 한 번 실행하며 복구된 이전 이벤트를 거부한다.
  function retry() { if (query.isError && isCurrent()) { if (status.current?.contains(document.activeElement)) status.current.focus(); return query.refetch(); } }
  const responsePrepared = !!responseKey && responseKey === retained.current?.responseKey;
  return { ...query, responsePrepared, retained: retained.current && (retained.current.key === entry.key || responsePrepared) ? retained.current.data : undefined, store, state, scope, entry, prepared: preparedAt === entry.key, status, isCurrent, retry, editable: preview.session.role === "owner" && state.scenario !== "denied" && state.scenario !== "empty" };
}
