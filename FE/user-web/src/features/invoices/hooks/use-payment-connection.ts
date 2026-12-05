import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useInvoicePaymentStore } from "../data/payment-context";
import { usePaymentEntry } from "./use-payment-entry";

// 기능 : 정상 publish의 이전 표시와 현재 조회를 분리하고 실패 객체에만 Retry를 허용한다.
export function usePaymentConnection(scope: PreviewScope) {
  const { store, state } = useInvoicePaymentStore(); const { runtime } = usePreviewEnvironment(); const entry = usePaymentEntry(); const client = useQueryClient();
  const key = ["mock-invoice-payments", scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, state.version];
  // 기능 : 공유 연결 조회는 외부 문맥 변경에 취소하고 모달의 닫기와는 독립시킨다.
  async function read(signal: AbortSignal) {
    const controller = new AbortController();
    // 기능 : 실제 사용자 또는 결제 범위가 바뀌면 늦은 조회를 중단한다.
    function invalidate() { if (runtime.getSnapshot().revision !== scope.revision || store.getSnapshot().contextRevision !== state.contextRevision) controller.abort(); }
    const stops = [runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    try { return await store.read(scope, AbortSignal.any([signal, controller.signal])); } finally { stops.forEach(stop => stop()); }
  }
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => read(signal), gcTime: 0, retry: false, refetchOnMount: false,
    // 기능 : 저장 후 재조회만 이전 값을 유지하여 토글 초점을 보존한다.
    placeholderData(previous, previousQuery) { return previousQuery?.queryKey.slice(0, -1).every((value, index) => value === key[index]) ? previous : undefined; },
  });
  // 기능 : 같은 방문·원본 버전·조회 완료 결과에 속한 이벤트만 허용한다.
  function isCurrent() { const current = client.getQueryState(key); return entry.isCurrent() && store.getSnapshot() === state && current?.fetchStatus === 'idle' && current.data === query.data && current.error === query.error && current.dataUpdatedAt === query.dataUpdatedAt && current.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 실패한 조회의 Retry는 중복 실행과 복구 후 이전 콜백을 차단한다.
  function retry() { if (query.isError && isCurrent()) return query.refetch(); }
  return { ...query, isCurrent, retry, entry };
}
