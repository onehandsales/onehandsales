import { useEffect, useRef, useState } from "react";
import { useInvoiceEntry } from "./use-invoice-entry";

// 기능 : 청구서 변경을 실제 방문과 연결하고 정상 저장 publish 중에는 요청을 유지한다.
export function useInvoiceMutation(boundary?: { isCurrent(): boolean; lifetime: { controller: AbortController } }) {
  const entry = useInvoiceEntry();
  const request = useRef<AbortController | null>(null); const closed = useRef(false);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 닫힌 폼·이전 이력·이전 사용자 범위의 이벤트를 거부한다.
  function current() { return !closed.current && entry.isCurrent() && (!boundary || boundary.isCurrent()); }
  // 기능 : 렌더 전 요청 잠금을 검사한다.
  function locked() { return request.current !== null; }
  // 기능 : 요청 소유자만 결과·오류·finally를 반영한다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (!current() || locked()) return;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try { const result = await operation(controller.signal); if (current() && !controller.signal.aborted && request.current === controller) return result; }
    catch (reason) { if (current() && !controller.signal.aborted && request.current === controller) setError(reason instanceof Error ? reason.message : "Unable to save. Please try again."); }
    finally { if (request.current === controller) { request.current = null; if (current()) setPending(false); } }
  }
  // 기능 : 현재 변경 폼의 명시 취소는 현재 요청을 폐기하고 같은 편집기의 새 의도는 허용한다.
  function cancel() { if (!current()) return false; request.current?.abort(); request.current = null; setPending(false); setError(""); return true; }
  // 기능 : 모달 닫기는 현재 열기를 한 번만 소비한다.
  function close() { if (!cancel()) return false; closed.current = true; return true; }
  useEffect(function bindLifetime() {
    closed.current = false; const signal = entry.lifetime.controller.signal;
    // 기능 : 라우터·범위 변경을 React 정리 전에 진행 요청으로 전달한다.
    function abort() { request.current?.abort(); request.current = null; }
    signal.addEventListener('abort', abort); const extra = boundary?.lifetime.controller.signal; extra?.addEventListener('abort', abort);
    return function cleanup() { signal.removeEventListener('abort', abort); extra?.removeEventListener('abort', abort); closed.current = true; abort(); };
  }, [entry, boundary]);
  return { run, cancel, close, pending, error, current, locked, entry };
}
