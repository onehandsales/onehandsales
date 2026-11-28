import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
// 기능 : 서비스 변경의 중복 클릭·초안 취소·이탈을 한 요청 수명으로 관리한다.
export function useServiceMutation() {
  const { state: preview } = usePreviewEnvironment(); const { state } = useServiceStore();
  const request = useRef<AbortController | null>(null); const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 첫 요청만 실행하고 실패 초안의 재시도를 허용한다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (request.current) return; const controller = new AbortController(); request.current = controller; setPending(true);
    try { const result = await operation(controller.signal); if (!controller.signal.aborted && request.current === controller) { setError(""); return result; } }
    catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to save. Please try again."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 닫기 의도를 즉시 요청에 반영한다.
  function cancel() { request.current?.abort(); request.current = null; setPending(false); setError(""); }
  // 기능 : 계정·workspace·장애 설정·컴포넌트 이탈 시 늦은 저장을 취소한다.
  useEffect(function bindLifetime() { setPending(false); setError(""); return function cleanup() { request.current?.abort(); request.current = null; }; }, [preview.revision, state.scenario]);
  return { run, cancel, pending, error };
}
