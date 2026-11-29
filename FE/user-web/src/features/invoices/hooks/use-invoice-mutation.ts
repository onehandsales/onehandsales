import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
// 기능 : 중복 제출·초안 취소·시나리오와 문맥 변경을 한 요청 수명으로 처리한다.
export function useInvoiceMutation() {
  const { state: preview } = usePreviewEnvironment(); const { state } = useInvoiceStore(); const request = useRef<AbortController | null>(null); const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 첫 요청만 실행하고 실패한 초안은 재시도할 수 있도록 남긴다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (request.current) return; const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try { const result = await operation(controller.signal); if (!controller.signal.aborted && request.current === controller) return result; }
    catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to save. Please try again."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 닫기 의도를 늦은 쓰기보다 먼저 반영한다.
  function cancel() { request.current?.abort(); request.current = null; setPending(false); setError(""); }
  // 기능 : scope·scenario·표본·컴포넌트 수명에 진행 요청을 묶는다.
  useEffect(function lifetime() { return function cleanup() { request.current?.abort(); request.current = null; }; }, [preview.revision, state.scenario, state.sample]);
  return { run, cancel, pending, error };
}
