import { useEffect, useRef, useState } from "react";
import { useServiceEntry } from "./use-service-entry";

// 기능 : 방문별 변경 요청을 동기 잠금·닫기·외부 문맥의 실제 수명에 연결한다.
export function useServiceMutation() {
  const entry = useServiceEntry();
  const request = useRef<AbortController | null>(null); const closed = useRef(false);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 정상 저장 publish는 허용하고 닫힌 폼이나 이전 방문은 즉시 거부한다.
  function current() { return !closed.current && entry.isCurrent(); }
  // 기능 : 렌더 전 진행 상태를 읽어 연속 입력과 중복 요청을 차단한다.
  function locked() { return request.current !== null; }
  // 기능 : 동일 요청의 완료와 정리만 반영하고 이전 finally는 새 잠금을 해제하지 않는다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (!current() || locked()) return;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try { const result = await operation(controller.signal); if (current() && !controller.signal.aborted && request.current === controller) return result; }
    catch (reason) { if (current() && !controller.signal.aborted && request.current === controller) setError(reason instanceof Error ? reason.message : "Unable to save. Please try again."); }
    finally { if (request.current === controller) { request.current = null; if (current()) setPending(false); } }
  }
  // 기능 : 현재 폼을 닫는 의도는 한 번만 소비하고 진행 요청을 취소한다.
  function cancel() { if (!current()) return false; closed.current = true; request.current?.abort(); request.current = null; return true; }
  // 기능 : 방문 신호와 요청 취소를 연결하고 구독·잠금을 함께 정리한다.
  useEffect(function bindLifetime() {
    closed.current = false; const signal = entry.lifetime.controller.signal;
    // 기능 : 실제 라우터·범위 변경 신호를 React 정리 전 요청에 전달한다.
    function abort() { request.current?.abort(); request.current = null; }
    signal.addEventListener('abort', abort);
    return function cleanup() { signal.removeEventListener('abort', abort); closed.current = true; abort(); };
  }, [entry]);
  return { run, cancel, pending, error, current, locked, entry };
}
