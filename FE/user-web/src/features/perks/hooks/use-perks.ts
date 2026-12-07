import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope, type PreviewVisit } from "@/features/preview";
import { createPerksSource } from "../data/perks-source";
// 기능 : 실제 방문·현재 조회를 분리하고 이전 카드·Retry가 새 조회를 사용하지 못하게 한다.
export function usePerks(visit: PreviewVisit) {
  const { state, runtime } = usePreviewEnvironment(), client = useQueryClient(), sequence = useRef(0);
  const [source] = useState(() => createPerksSource(runtime));
  const scope: PreviewScope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  const key = ["perks", "mock", scope.actorId, scope.workspaceId, scope.revision, visit.key];
  const query = useQuery({ queryKey: key,
    // 기능 : 읽기 시작부터 과거 카드 제어를 차단하고 방문 이탈 시 진행 조회를 취소한다.
    queryFn: ({ signal }) => { sequence.current++; return source.read(scope, AbortSignal.any([signal, visit.signal()])); },
    networkMode: "always", retry: false, refetchOnReconnect: false, refetchOnWindowFocus: false, gcTime: 0 });
  const readId = sequence.current;
  // 기능 : 성공·실패 상태와 별개로 현재 읽기 차수에 속하는 제어인지 확인한다.
  function isCurrent() { return visit.isCurrent() && sequence.current === readId; }
  // 기능 : 렌더된 카탈로그와 실제 Query의 현재 결과가 모두 일치할 때만 CTA를 허용한다.
  function canRead() { const current = client.getQueryState(key); return visit.isCurrent() && sequence.current === readId && current?.fetchStatus === "idle" && current.status === "success" && !!query.data && current.data === query.data; }
  // 기능 : 현재 실패한 조회만 재시도하고 과거 Retry의 새 요청 생성을 거부한다.
  function retry() { const current = client.getQueryState(key); if (!visit.isCurrent() || sequence.current !== readId || !query.isError || current?.error !== query.error || current.fetchStatus !== "idle" || current.status !== "error") return false; void query.refetch(); return true; }
  return { ...query, readId, isCurrent, canRead, retry };
}
