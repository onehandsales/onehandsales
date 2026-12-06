import { useEffect, useRef, useState } from "react";
import { useSchedulingEntry } from "./use-scheduling-entry";

// 기능 : 예약 요청을 실제 방문·범위에 연결하고 이전 취소와 완료를 현재 요청에서 분리한다.
export function useSchedulingMutation() {
  const entry = useSchedulingEntry();
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 렌더 전에도 진행 중 요청을 확인한다.
  function isBusy() { return request.current !== null; }
  // 기능 : 첫 실행을 잠그고 이력·범위 변경 순간에 중단하며 해당 요청만 결과를 처리한다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (!entry.isCurrent() || request.current) return;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    try { const result = await operation(signal); if (!signal.aborted && request.current === controller && entry.isCurrent()) return result; }
    catch (reason) { if (!signal.aborted && request.current === controller && entry.isCurrent()) setError(reason instanceof Error ? reason.message : "Unable to save. Please try again."); }
    finally { if (request.current === controller) { request.current = null; if (entry.isCurrent()) setPending(false); } }
  }
  // 기능 : 현재 방문의 명시적 취소만 현재 요청과 오류를 정리한다.
  function cancel() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); setError(""); }
  useEffect(function bindVisit() {
    setPending(false); setError("");
    // 기능 : 이탈한 요청만 정리하여 새 방문의 잠금을 해제하지 않는다.
    return function dispose() { request.current?.abort(); request.current = null; };
  }, [entry.key]);
  return { run, cancel, pending, error, isBusy, entry, isCurrent: entry.isCurrent };
}
