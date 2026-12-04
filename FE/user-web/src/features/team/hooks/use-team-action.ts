import { useCallback, useEffect, useRef, useState } from "react";
import type { useTeamEntry } from "./use-team-entry";
// 기능 : 모달의 제출과 종료 수명을 분리해 닫기 직후부터 이전 요청과 재실행을 차단한다.
export function useTeamAction(entry?: ReturnType<typeof useTeamEntry>) {
  const closed = useRef(false);
  const request = useRef<AbortController | null>(null); const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : StrictMode의 재설정을 허용하고 모달이 사라지면 진행 요청과 이전 실행을 폐기한다.
  useEffect(function cancelOnLeave() {
    closed.current = false;
    // 기능 : 제거된 모달의 요청과 오래된 이벤트를 함께 무효화한다.
    return function cleanup() { closed.current = true; request.current?.abort(); request.current = null; };
  }, []);
  // 기능 : 중복 실행을 동기적으로 차단하고 실패할 때 같은 입력으로 재시도를 허용한다.
  async function run(action: (signal: AbortSignal) => Promise<unknown>, onSuccess: () => void) {
    if (closed.current || request.current || (entry && !entry.isCurrent())) return; const current = new AbortController(); request.current = current; setPending(true);
    const signal = entry ? AbortSignal.any([current.signal, entry.lifetime.controller.signal]) : current.signal;
    // 이유 : 재시도 직후 오류 영역을 없애면 버튼이 이동해 두 번째 클릭이 배경 취소로 바뀐다. 오류는 다음 결과까지 유지한다.
    try { await action(signal); if (request.current === current && !signal.aborted && (!entry || entry.isCurrent())) { closed.current = true; onSuccess(); } }
    catch (reason) { if (request.current === current && !signal.aborted && (!entry || entry.isCurrent()) && !(reason instanceof DOMException && reason.name === "AbortError")) setError(reason instanceof Error ? reason.message : "Unable to update the local team."); }
    finally { if (request.current === current) { request.current = null; setPending(false); } }
  }
  // 기능 : 닫기 의도를 동기적으로 확정해 정리 전 재제출과 중복 닫기를 거부한다.
  const cancel = useCallback(function cancel() {
    if (closed.current || (entry && !entry.isCurrent())) return false;
    closed.current = true; request.current?.abort(); request.current = null; setPending(false); setError("");
    return true;
  }, [entry]);
  return { pending, error, setError, run, cancel };
}
