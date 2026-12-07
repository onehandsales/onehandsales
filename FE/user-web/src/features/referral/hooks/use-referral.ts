import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope, type PreviewVisit } from "@/features/preview";
import { createReferralSource } from "../data/referral-source";
import { ReferralCopyError, writeReferralLink } from "../data/referral-clipboard";
import { referralUrl, type CopyStatus } from "../model/referral";

// 기능 : 현재 조회와 복사 시도를 분리해 첫 URL·동기 잠금·이전 방문의 늦은 결과를 관리한다.
export function useReferral(visit: PreviewVisit) {
  const { runtime, state } = usePreviewEnvironment(), client = useQueryClient();
  const scope: PreviewScope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  const [source] = useState(() => createReferralSource(runtime));
  const readSequence = useRef(0), sequence = useRef(0), pending = useRef(false), intent = useRef<string | null>(null);
  const key = ["referral", "mock", scope.actorId, scope.workspaceId, scope.revision, visit.key];
  const query = useQuery({ queryKey: key,
    // 기능 : 읽기 시작부터 이전 제어를 무효화하고 현재 방문과 Query의 취소를 함께 반영한다.
    queryFn: ({ signal }) => { readSequence.current++; return source.read(scope, AbortSignal.any([signal, visit.signal()])); },
    networkMode: "always", retry: false, refetchOnReconnect: false, refetchOnWindowFocus: false, gcTime: 0 });
  const [copyState, setCopyState] = useState<{ status: CopyStatus; error: string | null; id: number }>({ status: "idle", error: null, id: 0 });
  const readId = readSequence.current, url = query.data ? referralUrl(query.data.code, window.location.origin) : "";
  // 기능 : 새 읽기 또는 이탈에서 UI 의도만 폐기하며 이미 시작한 클립보드 쓰기는 취소했다고 표현하지 않는다.
  useEffect(function bindCopy() {
    sequence.current++; pending.current = false; intent.current = null;
    setCopyState({ status: "idle", error: null, id: sequence.current });
    // 기능 : 이전 Promise가 새 방문의 잠금·안내를 변경하지 못하게 한다.
    function dispose() { sequence.current++; pending.current = false; intent.current = null; }
    const signal = visit.signal(); signal.addEventListener("abort", dispose);
    return function cleanup() { signal.removeEventListener("abort", dispose); dispose(); };
  }, [visit, readId]);
  // 기능 : 성공 여부와 별개로 현재 읽기 차수의 조합·제어만 허용한다.
  function isCurrentRead() { return visit.isCurrent() && readSequence.current === readId; }
  // 기능 : 렌더된 자료와 실제 현재 Query가 모두 유효할 때만 읽기 제어를 허용한다.
  function canRead() { const current = client.getQueryState(key); return visit.isCurrent() && readSequence.current === readId && current?.fetchStatus === "idle" && current.status === "success" && !!query.data && current.data === query.data; }
  // 기능 : 현재 실패한 읽기만 재시도하고 복구 후 과거 Retry는 거부한다.
  function retry() { const current = client.getQueryState(key); if (!visit.isCurrent() || readSequence.current !== readId || !query.isError || current?.error !== query.error || current.fetchStatus !== "idle" || current.status !== "error") return false; void query.refetch(); return true; }
  // 기능 : 실제 빈 표본의 명시 재조회만 허용한다.
  function reload() { const current = client.getQueryState(key); if (!visit.isCurrent() || readSequence.current !== readId || current?.fetchStatus !== "idle" || current.status !== "success" || current.data !== null) return false; void query.refetch(); return true; }
  // 기능 : 현재 시도의 잠금과 표시 차수가 모두 일치할 때만 새 복사 제어를 허용한다.
  function canCopy() { return canRead() && !pending.current && copyState.id === sequence.current; }
  // 기능 : 첫 유효 URL을 고정하고 같은 의도 재시도와 새로운 복사 시도의 완료를 분리한다.
  async function copy() {
    if (!canCopy()) return false;
    pending.current = true; intent.current ??= url; const id = ++sequence.current;
    setCopyState({ status: "pending", error: null, id });
    // 기능 : 현재 시도의 결과만 안내와 잠금에 반영한다.
    function active() { return canRead() && sequence.current === id; }
    try { await writeReferralLink(intent.current); if (active()) { intent.current = null; setCopyState({ status: "success", error: null, id }); } }
    catch (cause) { if (active()) setCopyState({ status: cause instanceof ReferralCopyError ? cause.kind : "failed", error: cause instanceof Error ? cause.message : "The link could not be copied.", id }); }
    finally { if (sequence.current === id) pending.current = false; }
    return true;
  }
  // 기능 : 현재 완료 안내만 닫고 실패 의도의 최초 URL은 보존한다.
  function dismiss() { if (!canCopy()) return false; setCopyState({ status: "idle", error: null, id: copyState.id }); return true; }
  return { query, url, ...copyState, readId, isCurrentRead, canRead, canCopy, retry, reload, copy, dismiss };
}
