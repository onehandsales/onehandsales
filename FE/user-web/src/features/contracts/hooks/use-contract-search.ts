import { useEffect, useRef, useState } from "react";
import { useContractEntry } from "./use-contract-entry";
import { useContractComposition } from "./use-contract-composition";

// 기능 : 검색 입력의 연속 변경과 조합 확정을 마지막 URL 조건 하나로 반영한다.
export function useContractSearch(value: string, apply: (value: string) => void) {
  const entry = useContractEntry(); const composition = useContractComposition(entry.key, entry.isCurrent);
  const [draft, setDraft] = useState(value); const latest = useRef(value); const ticket = useRef(0);
  useEffect(function restore() { latest.current = value; setDraft(value); ticket.current++; const pending = ticket; return function dispose() { pending.current++; }; }, [value, entry.key]);
  // 기능 : 현재 방문의 마지막 입력만 예약 확정하고 외부 초점을 옮기지 않는다.
  function schedule() { const id = ++ticket.current; queueMicrotask(function commit() { if (id === ticket.current && entry.isCurrent() && !composition.blocked() && latest.current !== value) apply(latest.current); }); }
  // 기능 : 조합 중에는 입력만 보존하고 확정 뒤 URL로 반영한다.
  function change(value: string) { if (!entry.isCurrent()) return; latest.current = value; setDraft(value); schedule(); }
  // 기능 : 조합 종료 예약 이후 마지막 값을 반영한다.
  function end() { composition.end(); schedule(); }
  return { draft, change, end, start: composition.start, current: entry.isCurrent };
}
