import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useContext } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useClientStore } from "../data/client-context";
import { clientKey } from "../data/client-keys";
import { useClientEntry } from "./use-client-entry";
import { ClientEntryContext } from "../model/client-entry-context";
// 기능 : 고객 소비자가 현재 방문의 공유 조회를 사용하고 이탈 직후 이전 요청을 취소한다.
export function useClients() {
  const { state: preview, runtime } = usePreviewEnvironment(); const { store, state } = useClientStore(); const entry = useClientEntry(); const source = useContext(ClientEntryContext)!;
  if (!preview.session || !preview.workspaceId) throw new Error("Client workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  // 기능 : 공유 조회 자체가 방문 구독을 소유하여 소비 컴포넌트의 StrictMode 정리와 요청 수명을 분리한다.
  async function readEntry({ signal }: { signal: AbortSignal }) {
    const request = new AbortController();
    // 기능 : 실제 주소나 실행 범위가 바뀌면 저장소의 일회 오류 소비 전 조회를 취소한다.
    function invalidate() { if (source.getKey() !== entry.lifetime.key || runtime.getSnapshot().revision !== scope.revision || store.getSnapshot().contextRevision !== state.contextRevision) request.abort(); }
    const releases = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    try { return await store.read(scope, AbortSignal.any([signal, request.signal])); }
    finally { releases.forEach(release => release()); }
  }
  const query = useQuery({ queryKey: [...clientKey(scope, state.version), entry.key], queryFn: readEntry, gcTime: 0, placeholderData: keepPreviousData });
  return { ...query, store, state, scope };
}
