import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
// 기능 : 실행 범위별 청구서·설정을 조회하고 저장 버전 변경만 같은 문맥에서 재조회한다.
export function useInvoices() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useInvoiceStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Invoice workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const queryKey = ["mock-invoices", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.sample, state.version];
  const query = useQuery({ queryKey, queryFn: ({ signal }) => store.read(scope, signal), // 기능 : 버전만 바뀐 같은 조회 문맥에 한해 이전 결과를 유지한다.
    placeholderData: function keepScoped(data, previous) { return queryKey.slice(0, -1).every((value, index) => previous?.queryKey[index] === value) ? data : undefined; }, gcTime: 0, retry: false });
  return { ...query, scope, store, state, editable: preview.session.role === "owner" && state.scenario !== "denied" };
}
