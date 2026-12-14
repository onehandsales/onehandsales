import type { Message } from "@/lib/i18n/translate";
import { clientEditMessage } from "../model/client-display";
import { useCallback, useEffect, useRef, useState } from "react";
import { useClientEntry } from "./use-client-entry";
// 기능 : 한 편집기의 중복 실행·실패 표시·명시적 취소와 화면 이탈을 같은 요청 수명으로 처리한다.
export function useClientAction() {
  const entry = useClientEntry(); const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false); const [error, setError] = useState<Message | null>(null);
  const currentGeneration = useRef(0); const [generation, setGeneration] = useState(0);
  // 기능 : 같은 방문에서도 취소·재열기 이전의 편집 이벤트와 응답을 거부한다.
  const isCurrent = useCallback(function isCurrent() { return currentGeneration.current === generation && entry.isCurrent(); }, [entry, generation]);
  // 기능 : 현재 편집 수명을 즉시 종료하고 다음 렌더에서 새 편집·재시도를 허용한다.
  const cancel = useCallback(function cancel() {
    if (!isCurrent()) return;
    currentGeneration.current += 1; setGeneration(currentGeneration.current);
    request.current?.abort(); request.current = null; setPending(false); setError(null);
  }, [isCurrent]);
  // 기능 : 시나리오 변경·편집기 종료 이후 응답을 적용하지 않는다.
  useEffect(function bindRequest() { setPending(false); setError(null); return function dispose() { request.current?.abort(); request.current = null; }; }, [entry]);
  // 기능 : 성공한 현재 작업만 후속 UI에 전달하고 실패한 초안은 호출자가 유지한다.
  // 이유 : 재시도 시작에 오류 영역을 지우면 버튼이 이동해 더블클릭이 배경 닫기로 바뀔 수 있다.
  async function run(job: (signal: AbortSignal) => Promise<void>, onSuccess: () => void) {
    if (!isCurrent() || request.current) return;
    const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]); request.current = controller; setPending(true);
    try { await job(signal); if (!signal.aborted && request.current === controller && isCurrent()) { setError(null); onSuccess(); } }
    catch (reason) { if (!signal.aborted && isCurrent() && !(reason instanceof DOMException && reason.name === "AbortError")) setError(clientEditMessage(reason)); }
    finally { if (request.current === controller) { request.current = null; if (isCurrent()) setPending(false); } }
  }
  return { pending, error, cancel, run, entry, isCurrent };
}
