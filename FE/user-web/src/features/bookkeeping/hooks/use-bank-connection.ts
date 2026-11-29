import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import type { BankAttempt } from "../model/bank-connection";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";

// 기능 : 소개 읽기와 Continue 권한을 분리하고 취소·고정 재시도 후 같은 대상의 미연결 상태를 재조회한다.
export function useBankConnection(scope: PreviewScope) {
  const { store, state } = useBookkeepingStore(); const { state: preview } = usePreviewEnvironment();
  const query = useQuery({ queryKey: ["bank-status", scope.actorId, scope.workspaceId, scope.revision, state.scenario], queryFn: ({ signal }) => store.readBankStatus(scope, signal), retry: false, gcTime: 0 });
  const mutation = useBookkeepingMutation();
  const target = useRef<{ intent: string } | null>(null); const busy = useRef(false); const composing = useRef(false);
  const [phase, setPhase] = useState<"closed" | "intro" | "pending" | "failed" | "unsupported">("closed");
  const [attempt, setAttempt] = useState<BankAttempt | null>(null); const [cancelled, setCancelled] = useState(false);
  const canInspect = !!query.data && !query.error;
  const canContinue = preview.session?.role === "owner" && state.scenario !== "denied";
  const { actorId, workspaceId, revision } = scope;
  // 기능 : 이력·시나리오·사용자 이탈에서 진행 의도만 취소하고 장부와 연결 상태는 보존한다.
  useEffect(function lifetime() {
    return function dispose() { if (target.current) store.cancelBank({ actorId, workspaceId, revision }, target.current.intent); target.current = null; busy.current = false; };
  }, [store, actorId, workspaceId, revision, state.scenario]);
  // 기능 : 조회가 확인된 멤버도 소개를 읽되 시도·동의는 저장하지 않는다.
  function open() { if (!canInspect || query.isFetching || phase !== "closed") return; setCancelled(false); setAttempt(null); setPhase("intro"); }
  // 기능 : Continue 또는 실패 재시도에서 첫 의도를 유지하고 늦은 결과를 버린다.
  async function proceed() {
    // 1. IME·중복 실행·권한·종료 상태를 확인한 뒤 첫 Continue에서만 의도를 만든다.
    if (composing.current || busy.current || !canContinue || !["intro", "failed"].includes(phase)) return;
    const current = target.current ?? { intent: crypto.randomUUID() }; target.current = current; busy.current = true; setPhase("pending");
    // 2. 실제 인증 없이 가상 시도 결과만 요청한다.
    const result = await mutation.run(signal => store.continueBank(scope, current.intent, signal));
    // 3. 닫히거나 교체된 시도의 결과를 새 모달에 적용하지 않는다.
    if (target.current !== current) return;
    busy.current = false;
    if (result) { setAttempt(result); setPhase(result.phase === "unsupported" ? "unsupported" : "failed"); }
    else setPhase("failed");
  }
  // 기능 : 닫기는 진행 시도와 오류를 취소하고 실제 저장된 미연결 상태만 다시 읽는다.
  function close() {
    if (target.current) store.cancelBank(scope, target.current.intent);
    target.current = null; busy.current = false; composing.current = false; mutation.cancel();
    setCancelled(phase === "intro" || phase === "pending"); setPhase("closed"); setAttempt(null); void query.refetch();
  }
  return { query, phase, attempt, cancelled, canInspect, canContinue, composing, error: mutation.error, open, proceed, close };
}
