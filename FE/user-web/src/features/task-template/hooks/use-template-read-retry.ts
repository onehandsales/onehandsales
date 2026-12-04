import { useQueryClient } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import { useTemplateEntry } from "./use-template-entry";

type FailedRead = { queryKey: QueryKey; error: Error | null; refetch: () => Promise<unknown>; state: { version: number }; store: { getSnapshot: () => { version: number } } };

// 기능 : 템플릿 화면의 현재 실패 조회만 재시도하여 이전 방문·중복·복구 후 이벤트를 거부한다.
export function useTemplateReadRetry(reads: FailedRead[], isOpen?: () => boolean) {
  const client = useQueryClient(); const entry = useTemplateEntry();
  // 기능 : 실제 캐시의 오류와 진행 상태를 확인하고 실패한 원본에만 재조회를 요청한다.
  return function retry() {
    if (!entry.isCurrent() || isOpen && !isOpen()) return false;
    let started = false;
    for (const read of reads) {
      if (read.store.getSnapshot().version !== read.state.version) continue;
      const current = client.getQueryState(read.queryKey);
      if (read.error && current?.status === "error" && current.fetchStatus === "idle" && current.error === read.error) { started = true; void read.refetch(); }
    }
    return started;
  };
}
