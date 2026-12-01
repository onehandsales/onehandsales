import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { createReferralSource } from "../data/referral-source";
import { ReferralCopyError, writeReferralLink } from "../data/referral-clipboard";
import { referralUrl, type CopyStatus } from "../model/referral";
// 기능 : 사용자별 조회와 복사 시도를 분리하고 같은 요청의 재시도 및 늦은 UI 결과 폐기를 조정한다.
export function useReferral() {
  const { runtime, state } = usePreviewEnvironment();
  const scope: PreviewScope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  const [source] = useState(() => createReferralSource(runtime));
  const query = useQuery({ queryKey: ["referral", "mock", scope.actorId, scope.workspaceId, scope.revision], queryFn: ({ signal }) => source.read(scope, signal), networkMode: "always", retry: false });
  const [status, setStatus] = useState<CopyStatus>("idle"), [error, setError] = useState<string | null>(null);
  const alive = useRef(true), pending = useRef(false), intent = useRef<string | null>(null);
  const url = query.data ? referralUrl(query.data.code, window.location.origin) : "";
  // 기능 : 화면 종료 시 완료 표시만 무효화하며 이미 요청한 OS 클립보드 쓰기의 취소를 주장하지 않는다.
  useEffect(function copyLifetime() {
    alive.current = true;
    // 기능 : 언마운트된 화면의 후속 표시를 무효화한다.
    return function dispose() { alive.current = false; };
  }, []);
  // 기능 : 실제 클릭에서만 최초 URL을 고정해 쓰며 중복 조작·다른 세션의 늦은 완료 표시를 막는다.
  async function copy() {
    // 1. 현재 문맥과 중복 실행을 검사하고 최초 URL을 고정한다.
    if (pending.current || !url || query.isFetching || query.isError) return;
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) return;
    pending.current = true; intent.current ??= url; setStatus("pending"); setError(null);
    // 2. 실제 쓰기 결과를 기다리고 살아 있는 문맥에만 안내를 반영한다.
    try { await writeReferralLink(intent.current); if (isCurrent()) { setStatus("success"); intent.current = null; } }
    catch (cause) { if (isCurrent()) { setStatus(cause instanceof ReferralCopyError ? cause.kind : "failed"); setError(cause instanceof Error ? cause.message : "The link could not be copied."); } }
    finally { pending.current = false; }
  }
  // 기능 : 복사 응답이 시작한 사용자·작업공간·차수와 아직 열린 화면에만 속하는지 확인한다.
  function isCurrent() { const current = runtime.getSnapshot(); return alive.current && current.revision === scope.revision && current.session?.id === scope.actorId && current.workspaceId === scope.workspaceId; }
  // 기능 : 안내만 닫고 URL·현황·실패 재시도 대상은 보존한다.
  function dismiss() { setStatus("idle"); setError(null); }
  return { query, url, status, error, copy, dismiss };
}
