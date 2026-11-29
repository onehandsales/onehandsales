import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useInvoicePaymentStore } from "../data/payment-context";
// 기능 : 목록 배너와 방법 모달이 같은 연결 조회 키를 사용하고 다른 문맥의 이전 결과는 폐기한다.
export function usePaymentConnection(scope: PreviewScope) {
  const { store, state } = useInvoicePaymentStore(); const key = ["mock-invoice-payments", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.version];
  return useQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, signal), gcTime: 0, retry: false,
    // 기능 : 저장 후 재조회만 이전 값을 유지하여 토글 초점을 보존한다.
    placeholderData(previous, previousQuery) { return previousQuery?.queryKey.slice(0, -1).every((value, index) => value === key[index]) ? previous : undefined; },
  });
}
