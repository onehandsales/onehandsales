import { useEffect, useRef, useState } from "react";
import { useTemplateEntry } from "./use-template-entry";

// 기능 : 템플릿 작성 또는 적용 경계에서 중복·취소·문맥 이탈과 실패 입력 수명을 분리한다.
export function useTemplateMutation(boundary?: ReturnType<typeof useTemplateEntry>) {
  const ownEntry = useTemplateEntry(); const entry = boundary ?? ownEntry; const request = useRef<AbortController | null>(null);
  const renderedRequest = request.current;
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 한 의도를 실행하고 살아 있는 요청의 결과만 호출자에게 전달한다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (!entry.isCurrent() || request.current) return; const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.signal()]); request.current = controller; setPending(true);
    try { const result = await operation(signal); if (!signal.aborted && entry.isCurrent() && request.current === controller) { setError(""); return result; } }
    catch (reason) { if (!signal.aborted && entry.isCurrent()) setError(reason instanceof Error ? reason.message : "Unable to save. Please try again."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 취소한 요청의 후속 결과와 오류를 폐기한다.
  function cancel() { if (!entry.isCurrent() || !renderedRequest || request.current !== renderedRequest) return false; request.current.abort(); request.current = null; setPending(false); setError(""); return true; }
  // 기능 : 계정·workspace·시나리오와 컴포넌트 수명을 넘는 요청을 중단한다.
  useEffect(function bindLifetime() {
    setPending(false); setError("");
    // 기능 : 이전 문맥의 요청이 현재 화면을 변경하지 못하게 한다.
    return function abortPrevious() { request.current?.abort(); request.current = null; };
  }, [entry.key]);
  // 기능 : 진행 상태 렌더 이전에도 현재 요청의 입력 잠금을 확인한다.
  function isPending() { return request.current !== null; }
  return { run, cancel, isPending, pending, error, entry };
}
