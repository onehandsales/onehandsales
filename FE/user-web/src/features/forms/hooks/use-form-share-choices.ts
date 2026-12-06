import { useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { useFormEntry } from "./use-form-entry";

// 기능 : 수신 선택지를 현재 방문과 원본 버전에 묶고 실패한 조회만 다시 실행한다.
export function useFormShareChoices(scope: PreviewScope, enabled: boolean, canUse: () => boolean) {
  const { store, state } = useFormStore(); const entry = useFormEntry(); const client = useQueryClient(); const status = useRef<HTMLDivElement>(null);
  const key = ["form-share-choices", scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, state.version, entry.key];
  const query = useQuery({ queryKey: key, queryFn: ({signal}) => store.shareChoices(scope, AbortSignal.any([signal, entry.lifetime.controller.signal])), enabled, retry: false, gcTime: 0 });
  // 기능 : 이전 성공 데이터나 복구된 오류의 제어를 현재 선택지로 사용하지 않는다.
  function current() { const now = client.getQueryState(key); return enabled && entry.isCurrent() && store.getSnapshot() === state && now?.fetchStatus === "idle" && now.data === query.data && now.error === query.error && now.dataUpdatedAt === query.dataUpdatedAt && now.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 현재 실패의 재시도는 진행 중 상태에 초점을 남기고 외부 초점은 보존한다.
  function retry() { if (!canUse() || !query.isError || !current()) return; if (status.current?.contains(document.activeElement)) status.current.focus(); return query.refetch(); }
  return { ...query, status, retry, ready: () => current() && query.isSuccess };
}
