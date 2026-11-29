import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
// 기능 : 장부 저장의 중복 클릭·실패·취소·문맥 이탈을 한 요청 수명으로 관리한다.
export function useBookkeepingMutation() {
  const { state: preview } = usePreviewEnvironment(); const { state } = useBookkeepingStore(); const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 같은 실행 중 추가 저장을 차단하고 실패 내용만 표시한다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (request.current) return; const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try { const value = await operation(controller.signal); if (!controller.signal.aborted && request.current === controller) return value; }
    catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to save."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 닫기 시 실제 지연 저장과 오류를 함께 폐기한다.
  function cancel() { request.current?.abort(); request.current = null; setPending(false); setError(""); }
  // 기능 : 이탈과 접근 범위 변경에서 늦은 저장을 취소한다.
  useEffect(function lifetime() { return function cleanup() { request.current?.abort(); request.current = null; }; }, [preview.revision, state.scenario]);
  return { run, cancel, pending, error, setError };
}
