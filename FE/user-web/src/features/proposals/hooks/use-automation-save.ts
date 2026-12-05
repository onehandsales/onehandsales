import { useEffect, useRef, useState } from "react";
import { useAutomationEntry } from "./use-automation-query";
import { useProposalComposition } from "./use-proposal-composition";

// 기능 : 자동화 화면 열기·요청·조합·확정 후 조회를 분리하고 현재 소유자의 완료만 반영한다.
export function useAutomationSave(screen?: AbortSignal) {
  const entry = useAutomationEntry(); const request = useRef<AbortController | null>(null); const closed = useRef(false);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 닫기와 실제 방문 변경 직후 이전 입력·저장·완료를 차단한다.
  function current() { return !closed.current && entry.current() && !screen?.aborted; }
  const composition = useProposalComposition(entry.key, current);
  // 기능 : 렌더 전 첫 요청의 동기 잠금을 검사한다.
  function busy() { return request.current !== null; }
  // 기능 : 현재 화면의 검증 오류와 수정 후 해제를 표시한다.
  function issue(message: string) { if (current() && !busy()) setError(message); }
  // 기능 : 같은 요청의 결과·오류·finally만 소비하며 취소된 요청의 후속 표시를 폐기한다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (!current() || busy() || composition.blocked()) return;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try { const result = await operation(controller.signal); if (current() && !controller.signal.aborted && request.current === controller) return result; }
    catch (reason) { if (current() && !controller.signal.aborted && request.current === controller) setError(reason instanceof Error ? reason.message : "Unable to save automation."); }
    finally { if (request.current === controller) { request.current = null; if (current()) setPending(false); } }
  }
  // 기능 : 현재 자동화 열기를 즉시 소비하여 React 정리 전 중복 닫기와 저장을 거부한다.
  function close() { if (!current()) return false; closed.current = true; request.current?.abort(); request.current = null; return true; }
  // 기능 : 같은 화면의 요청을 방문·하위 취소와 연결하고 StrictMode 재설치를 허용한다.
  useEffect(function bindSave() {
    closed.current = false; const signal = entry.lifetime.controller.signal;
    // 기능 : 방문·범위·하위 취소를 진행 요청에 즉시 전파한다.
    function abort() { request.current?.abort(); request.current = null; }
    signal.addEventListener('abort', abort); screen?.addEventListener('abort', abort);
    // 기능 : 이전 요청과 취소 listener를 해제하여 새 열기의 잠금을 건드리지 않는다.
    return function cleanup() { closed.current = true; abort(); signal.removeEventListener('abort', abort); screen?.removeEventListener('abort', abort); };
  }, [entry, screen]);
  return { current, busy, run, close, issue, composition, pending, error };
}
