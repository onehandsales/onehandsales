import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useClientModeStore } from "../data/client-mode-context";
import { accountKey } from "../data/account-keys";

// 기능 : 본인·작업공간·접근 차수별 로컬 조회를 네트워크 상태와 분리하고 모드 저장 명령을 제공하지 않는다.
export function useClientMode() {
  const { state: preview } = usePreviewEnvironment(), { store, state } = useClientModeStore();
  const query = useQuery({
    queryKey: accountKey("client-mode", preview, state.scenario),
    // 기능 : Query의 취소 신호와 확정된 본인 ID로만 관찰 표본을 조회한다.
    queryFn: ({ signal }) => {
      if (!preview.session || !preview.workspaceId) throw new Error("Sign in to view Client Mode.");
      return store.read({ actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }, preview.session.id, signal);
    },
    // 이유 : 메모리 표본은 오프라인에서도 조회하며 재연결로 열린 게이트·선택 안내·초점을 초기화하지 않는다.
    networkMode: "always", retry: false, staleTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false,
  });
  return { record: query.data, loading: query.isPending || query.isFetching, error: query.error?.message, retry: query.refetch };
}
