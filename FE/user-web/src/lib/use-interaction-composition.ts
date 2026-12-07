import { useEffect, useRef } from "react";
import type { KeyboardEvent } from "react";

// 기능 : 읽기 전용 제어와 모달의 조합·종료 확정 키를 각 방문 수명으로 격리한다.
export function useInteractionComposition(key: string, isCurrent: () => boolean) {
  const active = useRef(false), settling = useRef(false), ticket = useRef(0);
  // 기능 : 새 조합은 이전 종료 예약보다 우선한다.
  function start() { if (!isCurrent()) return; ticket.current++; active.current = true; settling.current = false; }
  // 기능 : 종료와 같은 처리 구간의 확정 키를 막고 다음 조합을 해제하지 않는다.
  function end() { if (!isCurrent() || !active.current) return; active.current = false; settling.current = true; const id = ++ticket.current; queueMicrotask(function release() { if (id === ticket.current) settling.current = false; }); }
  // 기능 : 닫기·이탈에서 조합과 이전 종료 예약을 폐기한다.
  function clear() { ticket.current++; active.current = false; settling.current = false; }
  // 기능 : 현재 조합 또는 종료 확정 구간인지 확인한다.
  function blocked() { return active.current || settling.current; }
  // 기능 : 일반 버튼 Enter는 유지하고 조합 확정 키만 차단한다.
  function guard(event: KeyboardEvent) { if (event.keyCode === 229 || (["Enter", " "].includes(event.key) && (event.nativeEvent.isComposing || blocked()))) { event.preventDefault(); event.stopPropagation(); } }
  useEffect(function bindComposition() { clear(); return clear; }, [key]);
  return { start, end, clear, blocked, guard };
}
