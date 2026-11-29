import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
// 기능 : 실행 범위별 청구서·설정을 조회하고 저장 버전 변경만 같은 문맥에서 재조회한다.
export function useInvoices() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useInvoiceStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Invoice workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const query = useQuery({ queryKey: ["mock-invoices", scope.actorId, scope.workspaceId, scope.revision, state.scenario, state.sample, state.version], queryFn: ({ signal }) => store.read(scope, signal), placeholderData: keepPreviousData, gcTime: 0, retry: false });
  return { ...query, scope, store, state, editable: preview.session.role === "owner" && state.scenario !== "denied" };
}
