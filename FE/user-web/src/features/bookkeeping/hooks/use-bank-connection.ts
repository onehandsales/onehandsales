import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import type { BankAttempt } from "../model/bank-connection";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";

type Phase = "closed" | "intro" | "pending" | "failed" | "unsupported";
type Opening = { intent: string | null; phase: Phase; sequence: number; busy: boolean };
// 기능 : 방문·소개 열기·시도 단계를 분리하고 현재 권한의 로컬 요청과 미연결 조회만 조정한다.
export function useBankConnection(scope: PreviewScope) {
  const { store, state } = useBookkeepingStore(); const { state: preview } = usePreviewEnvironment();
  const entry = useBookkeepingEntry(), client = useQueryClient(); const { actorId, workspaceId, revision } = scope;
  const key = ["bank-status", scope.actorId, scope.workspaceId, scope.revision, state.scenario, entry.key];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => store.readBankStatus(scope, AbortSignal.any([signal, entry.signal()])), retry: false, gcTime: 0 });
  const mutation = useBookkeepingMutation(entry);
  const opening = useRef<Opening | null>(null), life = useRef(0), composing = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const target = opening.current, cycle = life.current, sequence = target?.sequence;
  const [phase, setPhase] = useState<Phase>("closed");
  const [attempt, setAttempt] = useState<BankAttempt | null>(null); const [cancelled, setCancelled] = useState(false);
  const canInspect = !!query.data && !query.error;
  const canContinue = preview.session?.role === "owner" && state.scenario !== "denied";
  // 기능 : 실제 방문과 소개 열기가 현재인 제어만 수락한다.
  function current() { return entry.isCurrent() && cycle === life.current && target === opening.current; }
  // 기능 : 같은 소개의 현재 요청만 완료시키고 정상 장부 publish는 시도를 유지한다.
  function owns(value: Opening) { return entry.isCurrent() && opening.current === value; }
  // 기능 : 조합 종료 예약과 잠금을 폐기한다.
  function clearComposition() { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; composing.current = false; }
  // 기능 : 이탈·StrictMode 정리는 해당 진행 시도와 소개 참조만 폐기한다.
  useEffect(function lifetime() {
    return function dispose() { if (opening.current?.intent) store.cancelBank({ actorId, workspaceId, revision }, opening.current.intent); opening.current = null; clearComposition(); };
  }, [entry, store, actorId, workspaceId, revision]);
  // 기능 : 새로운 조합은 이전 조합 종료 예약을 취소한다.
  function compositionStart() { if (!current() || !target) return; clearComposition(); composing.current = true; }
  // 기능 : 조합 종료 직후 암묵 실행을 막고 같은 열기에만 잠금을 해제한다.
  function compositionEnd() { if (!current() || !target) return; clearComposition(); composing.current = true; timer.current = setTimeout(function release() { timer.current = null; if (owns(target)) composing.current = false; }, 0); }
  // 기능 : 229 Enter 뒤의 암묵 클릭도 한 구간 차단한다.
  function blockComposition() { if (!current() || !target) return; if (!composing.current) compositionEnd(); }
  // 기능 : 실패한 현재 상태 조회만 다시 읽고 복구·이동 후 이전 Retry를 거부한다.
  function retryRead() { const latest = client.getQueryState(key); if (!current() || target || !query.error || latest?.error !== query.error || latest.fetchStatus !== "idle") return; return query.refetch(); }
  // 기능 : 조회가 준비된 현재 진입에서 소개만 열고 Continue 전에는 의도 ID를 만들지 않는다.
  function open() { if (!current() || target || !canInspect || query.isFetching || client.getQueryState(key)?.fetchStatus !== "idle") return false; life.current++; opening.current = { intent: null, phase: "intro", sequence: 0, busy: false }; setCancelled(false); setAttempt(null); setPhase("intro"); return true; }
  // 기능 : 최초 의도의 결과만 현재 소개에 반영하고 재조회와 금융 연결을 분리한다.
  async function execute(value: Opening, intent: string) {
    const result = await mutation.run(signal => store.continueBank(scope, intent, signal));
    if (!owns(value)) return;
    value.busy = false; value.phase = result?.phase === "unsupported" ? "unsupported" : "failed";
    if (result) setAttempt(result); setPhase(value.phase);
  }
  // 기능 : 최초 유효 Continue만 의도를 만들고 같은 실패 재시도와 동기 중복을 구분한다.
  function proceed() {
    // 1. 현재 열기·요청 단계·권한·조합을 확인하고 렌더 전 잠금을 건다.
    if (!current() || !target || sequence !== target.sequence || composing.current || target.busy || !canContinue || !["intro", "failed"].includes(target.phase)) return false;
    target.intent ??= crypto.randomUUID(); target.busy = true; target.sequence++; target.phase = "pending"; setPhase("pending");
    // 2. 같은 의도를 고정하여 실제 인증 없는 로컬 시도만 요청한다.
    void execute(target, target.intent); return true;
  }
  // 기능 : 현재 열기만 닫아 진행 요청을 취소하고 확정 시도는 별도 미연결 조회로 확인한다.
  function close() {
    if (!current() || !target) return false;
    if (target.intent) store.cancelBank(scope, target.intent);
    life.current++; opening.current = null; clearComposition(); mutation.cancel();
    setCancelled(target.phase === "intro" || target.phase === "pending"); setPhase("closed"); setAttempt(null); void query.refetch(); return true;
  }
  return { query, phase, attempt, cancelled, canInspect, canContinue, composing, compositionStart, compositionEnd, blockComposition, current, entry, retryRead, error: mutation.error, open, proceed, close };
}
