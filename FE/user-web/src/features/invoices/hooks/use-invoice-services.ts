import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
// 기능 : 같은 청구 문맥의 서비스 추천만 조회하고 이전 권한·시나리오 결과는 폐기한다.
export function useInvoiceServices(scope: PreviewScope) { const { store, state } = useInvoiceStore(); return useQuery({ queryKey: ["invoice-services", scope.actorId, scope.workspaceId, scope.revision, state.scenario], queryFn: ({ signal }) => store.services(scope, signal), retry: false, gcTime: 0 }); }
