import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useAutomationStore } from "../data/proposal-automation-context";
import { useProposalStore } from "../data/proposal-context";
import { useProposalEntry } from "./use-proposal-entry";

// 기능 : 정상 저장 알림과 구분되는 자동화·참조 범위의 변경을 실제 방문 수명에 연결한다.
export function useAutomationEntry() {
  const visit = useProposalEntry(); const { store, state } = useAutomationStore();
  const lifetime = useMemo(() => ({ controller: new AbortController(), access: state.accessRevision, visit }), [visit, state.accessRevision]);
  // 기능 : 실제 방문과 자동화 접근 세대가 일치하는 현재 화면만 허용한다.
  const current = useCallback(() => visit.isCurrent() && !lifetime.controller.signal.aborted && store.getSnapshot().accessRevision === lifetime.access, [visit, lifetime, store]);
  // 기능 : 외부 범위 구독을 등록하고 StrictMode 재구독의 취소 상태를 복구한다.
  useEffect(function bindAutomationScope() {
    if (lifetime.controller.signal.aborted) lifetime.controller = new AbortController();
    // 기능 : React 정리 전에 외부 범위·방문 변경을 요청에 전달한다.
    function invalidate() { if (!visit.isCurrent() || store.getSnapshot().accessRevision !== lifetime.access) lifetime.controller.abort(); }
    const signal = visit.lifetime.controller.signal; signal.addEventListener('abort', invalidate); const stop = store.subscribe(invalidate); invalidate();
    // 기능 : 현재 구독과 소유 요청 수명을 해제한다.
    return function cleanup() { signal.removeEventListener('abort', invalidate); stop(); lifetime.controller.abort(); };
  }, [visit, lifetime, store]);
  return useMemo(() => ({ current, lifetime, visit, key: `${visit.key}:${lifetime.access}` }), [current, lifetime, visit]);
}
// 기능 : 문서별 현재 조회와 실제 실패 Retry를 분리하고 정상 publish 동안 표시 초안만 유지한다.
export function useProposalAutomation(id: string) {
  const { state: preview, runtime } = usePreviewEnvironment(); const { store, state } = useAutomationStore(); const { store: proposals } = useProposalStore();
  const entry = useAutomationEntry(); const client = useQueryClient();
  if (!preview.session || !preview.workspaceId) throw new Error("Automation workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const key = ["proposal-automation", scope.actorId, scope.workspaceId, scope.revision, id, state.accessRevision, state.version, entry.key];
  // 기능 : 상하위가 공유하는 조회는 개별 화면 정리 대신 실제 방문·범위 변경에서만 취소한다.
  async function read(signal: AbortSignal) {
    const controller = new AbortController(); const visit = entry.visit;
    // 기능 : 하위 취소가 상위 조회를 중단하지 않게 실제 라우터와 저장소 범위를 직접 확인한다.
    function invalidate() { if (visit.source.getKey() !== visit.lifetime.key || runtime.getSnapshot().revision !== scope.revision || proposals.getSnapshot().contextRevision !== visit.lifetime.context || store.getSnapshot().accessRevision !== state.accessRevision) controller.abort(); }
    const stops = [visit.source.subscribe(invalidate), runtime.subscribe(invalidate), proposals.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    try { return await store.read(scope, id, AbortSignal.any([signal, controller.signal])); } finally { stops.forEach(stop => stop()); }
  }
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => read(signal), retry: false, gcTime: 0, refetchOnMount: false });
  const prepared = useRef<typeof query.data>(undefined);
  // 기능 : 정상 publish 동안 초안 표시에 쓸 마지막 성공 조회만 보존한다.
  useEffect(function rememberPrepared() { if (query.isSuccess && !query.isFetching && entry.current()) prepared.current = query.data; }, [query.data, query.isSuccess, query.isFetching, entry]);
  // 기능 : 렌더된 결과와 실제 캐시·원본 버전이 같은 제어만 허용한다.
  function isCurrent() { const now = client.getQueryState(key); return entry.current() && store.getSnapshot() === state && now?.fetchStatus === 'idle' && now.data === query.data && now.error === query.error && now.dataUpdatedAt === query.dataUpdatedAt && now.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 실패한 현재 조회만 한 번 재시도하고 복구된 이전 Retry를 거부한다.
  function retry() { if (query.isError && isCurrent()) return query.refetch(); }
  return { ...query, store, scope, state, entry, isCurrent, retry, prepared: query.data ?? prepared.current, editable: preview.session.role === "owner" && state.scenario !== "denied" && !query.data?.readOnly };
}
