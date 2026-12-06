import { useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PreviewError, usePreviewEnvironment } from "@/features/preview";
import { useClientModeStore } from "../data/client-mode-context";
import { accountKey } from "../data/account-keys";
import { useAccountEntry } from "./use-account-entry";

// 기능 : 읽기 전용 본인 조회를 실제 방문·시나리오·취소와 연결하고 실패한 조회만 재시도한다.
export function useClientMode(enabled = true) {
  const { state: preview } = usePreviewEnvironment(), { store, state } = useClientModeStore();
  // 이유 : 이 저장소는 쓰기 publish가 없고 version은 조회 문맥 변경만 나타낸다.
  const context = useMemo(() => ({ subscribe: store.subscribe, getSnapshot: () => ({ contextRevision: store.getSnapshot().version }) }), [store]);
  const entry = useAccountEntry(context), client = useQueryClient(); const lock = useRef<object | null>(null);
  const key = useMemo(() => [...accountKey("client-mode", preview, state.scenario), entry.key], [preview, state.scenario, entry.key]);
  const query = useQuery({
    queryKey: key, enabled,
    // 기능 : 현재 방문의 본인 ID와 Query/방문 취소 신호로만 표본을 조회한다.
    queryFn: ({ signal }) => {
      if (!preview.session || !preview.workspaceId) throw new Error("Sign in to view Client Mode.");
      return store.read({ actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }, preview.session.id, AbortSignal.any([signal, entry.lifetime.controller.signal]));
    },
    // 이유 : 메모리 조회는 offline에서도 진행하고 reconnect가 게이트/초점을 초기화하지 않는다.
    networkMode: "always", retry: false, staleTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false,
  });
  useEffect(function bindQuery() {
    lock.current = null;
    // 기능 : 이전 방문의 조회와 캐시만 정리한다.
    return function cleanup() { void client.cancelQueries({ queryKey: key, exact: true }); client.removeQueries({ queryKey: key, exact: true }); };
  }, [client, key]);
  // 기능 : 렌더 전 재조회·범위 변경에서도 이전 데이터로 게이트를 열지 않는다.
  function canOpen() { const current = client.getQueryState(key); return enabled && entry.isCurrent() && !lock.current && current?.status === "success" && current.fetchStatus === "idle" && !!current.data; }
  const retryable = query.error instanceof PreviewError && query.error.kind === "read";
  // 기능 : 같은 실제 실패의 Retry만 동기 잠금으로 시작하고 과거 finally를 분리한다.
  function retry() {
    const current = client.getQueryState(key);
    if (!entry.isCurrent() || !enabled || lock.current || !retryable || current?.error !== query.error || current.fetchStatus !== "idle") return false;
    const request = {}; lock.current = request;
    void query.refetch({ cancelRefetch: false }).finally(() => { if (lock.current === request) lock.current = null; });
    return true;
  }
  return { entry, store, scenario: state.scenario, record: query.data, loading: query.isPending || query.isFetching, error: query.error?.message, retryable, retry, canOpen };
}
