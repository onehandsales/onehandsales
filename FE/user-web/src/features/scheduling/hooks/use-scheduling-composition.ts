import { useEffect, useRef } from "react";

// 기능 : 예약 입력의 조합과 종료 직후 확정 키를 방문별로 분리하고 이전 예약을 폐기한다.
export function useSchedulingComposition(key: string, isCurrent: () => boolean) {
  const active = useRef(false); const settling = useRef(false); const ticket = useRef(0);
  // 기능 : 새 조합은 이전 종료 예약보다 우선한다.
  function start() { if (!isCurrent()) return; ticket.current++; active.current = true; settling.current = false; }
  // 기능 : 조합 종료와 같은 처리 구간의 Enter를 차단하며 다음 조합을 해제하지 않는다.
  function end() { if (!isCurrent() || !active.current) return; active.current = false; settling.current = true; const id = ++ticket.current; queueMicrotask(function release() { if (id === ticket.current) settling.current = false; }); }
  // 기능 : 조합 상태를 놓친 keyCode229도 같은 처리 구간의 제출을 차단한다.
  function confirm() { if (!isCurrent()) return; settling.current = true; const id = ++ticket.current; queueMicrotask(function release() { if (id === ticket.current) settling.current = false; }); }
  // 기능 : 조합 종료 없이 초점이 이탈한 입력도 다음 편집을 막지 않게 정리한다.
  function clear() { ticket.current++; active.current = false; settling.current = false; }
  // 기능 : 현재 입력의 조합 또는 종료 확정 구간을 검사한다.
  function blocked() { return active.current || settling.current; }
  useEffect(function bindComposition() { clear(); return clear; }, [key]);
  return { start, end, clear, blocked, confirm };
}
