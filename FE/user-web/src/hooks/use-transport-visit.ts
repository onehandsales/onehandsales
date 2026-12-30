import { useLayoutEffect, useMemo, useRef, useState } from "react";

// 기능 : 화면·모달 방문과 브라우저 복원을 분리한다. 복원 후에는 소유자가 재인가한 새 범위만 연다.
export function useTransportVisit(key: string, context: AbortSignal, discard: () => void) {
  const latestDiscard = useRef(discard);
  // 기능 : 언어 전환처럼 정리 함수만 달라진 렌더는 같은 방문을 유지한다.
  useLayoutEffect(function keepOwner() { latestDiscard.current = discard; }, [discard]);
  const [blocked, setBlocked] = useState<AbortSignal>();
  const visit = useMemo(() => ({ key, context, controller: new AbortController(), hidden: false }), [key, context]);

  // 기능 : StrictMode의 구독 재설정과 pagehide의 실제 폐기를 구별한다.
  useLayoutEffect(function watchVisit() {
    if (!visit.hidden && visit.controller.signal.aborted) visit.controller = new AbortController();
    // 기능 : 현재 주체의 민감 표시와 자원을 정리하고 같은 세대를 다시 열지 않는다.
    function hide() {
      if (visit.hidden) return;
      visit.hidden = true;
      visit.controller.abort();
      setBlocked(visit.context);
      latestDiscard.current();
    }
    // 기능 : pagehide를 받지 못한 복원도 안전한 화면에서 다시 시작한다.
    function restore(event: PageTransitionEvent) { if (event.persisted) hide(); }
    if (context.aborted || context === blocked) hide();
    context.addEventListener("abort", hide);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    // 기능 : 이전 방문의 구독을 해제하고 처리가 끝나지 않은 요청을 취소한다.
    return function leave() {
      context.removeEventListener("abort", hide);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
      visit.controller.abort();
    };
  }, [visit, context, blocked]);
  return { blocked: blocked === context || context.aborted, signal: () => visit.controller.signal };
}
