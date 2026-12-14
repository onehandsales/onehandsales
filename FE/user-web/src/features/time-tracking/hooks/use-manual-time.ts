import { useEffect, useMemo, useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useTimeStore } from "../data/time-context";
import type { ManualTimeDraft } from "../model/time-types";
import { useTimeEntry } from "./use-time-entry";
// 기능 : 수동 초안·제출 snapshot·요청을 현재 방문에 묶고 실행 타이머와 독립시킨다.
export function useManualTime(scope: PreviewScope, initial: ManualTimeDraft, onSaved: () => void) {
  const { store } = useTimeStore(); const entry = useTimeEntry();
  const [draft, updateDraft] = useState(initial); const latest = useRef(draft);
  const [pending, setPending] = useState(false); const [error, setError] = useState<Error | null>(null);
  const request = useRef<AbortController | null>(null); const [submission] = useState(() => crypto.randomUUID());
  const visit = useMemo(() => ({ key: entry.key, closed: false }), [entry.key]);
  // 기능 : 범위·방문 변경과 StrictMode 정리에서 요청을 중단하되 같은 폼의 초안은 보존한다.
  useEffect(function lifetime() { setPending(false); setError(null); return () => { request.current?.abort(); request.current = null; }; }, [entry.key]);
  // 기능 : 닫기·이동 직후의 입력과 제출을 렌더 전에 거부한다.
  function isCurrent() { return !visit.closed && entry.isCurrent(); }
  // 기능 : 진행 렌더 이전에도 입력을 잠그고 연속 편집은 최신 초안에 병합한다.
  function change(patch: Partial<ManualTimeDraft>) { if (!isCurrent() || request.current) return; latest.current = { ...latest.current, ...patch }; updateDraft(latest.current); }
  // 기능 : 한 제출 snapshot과 현재 방문 신호로 저장하고 유효한 성공만 복귀시킨다.
  async function save() {
    if (!isCurrent() || request.current) return;
    const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.signal()]);
    const snapshot = { ...latest.current }; request.current = controller; setPending(true); setError(null);
    try { await store.manual(scope, snapshot, submission, signal); if (!signal.aborted && isCurrent()) { visit.closed = true; onSaved(); } }
    catch (reason) { if (!signal.aborted && isCurrent()) setError(reason instanceof Error ? reason : new Error("Unable to save time.")); }
    finally { if (request.current === controller) { request.current = null; if (isCurrent()) setPending(false); } }
  }
  // 기능 : 폼 취소를 즉시 확정하여 이전 취소·제출이 재열린 방문에 작용하지 못하게 한다.
  function cancel() { if (!isCurrent()) return false; visit.closed = true; request.current?.abort(); request.current = null; return true; }
  // 기능 : 아직 렌더되지 않은 저장 요청도 입력·제출의 잠금으로 확인한다.
  function isPending() { return request.current !== null; }
  return { isPending, draft, change, pending, error, save, cancel, isCurrent, entry };
}
