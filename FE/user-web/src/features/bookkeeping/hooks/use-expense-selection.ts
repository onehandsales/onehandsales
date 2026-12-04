import { useRef, useState } from "react";
import type { ExpenseTarget, LedgerExpense } from "../model/bookkeeping-types";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
// 기능 : 선택 시점 ID와 revision을 보존하며 표시 순서를 저장 대상으로 사용하지 않는다.
export function useExpenseSelection(canEdit: () => boolean) {
  const entry = useBookkeepingEntry(); const [state, setState] = useState({ active: false, targets: [] as ExpenseTarget[], cycle: 0 }); const latest = useRef(state); const cycle = state.cycle;
  // 기능 : 취소 전 선택 제어와 실제 방문/범위 이탈 뒤의 이벤트를 거부한다.
  function isCurrent() { return entry.isCurrent() && latest.current.cycle === cycle; }
  // 기능 : 렌더 전 선택 변경도 같은 최신 집합에 반영한다.
  function change(targets: ExpenseTarget[]) { latest.current = { ...latest.current, active: true, targets }; setState(latest.current); }
  // 기능 : 선택 모드를 열되 이전 선택을 임의로 추가하지 않는다.
  function start() { if (!isCurrent() || !canEdit()) return false; change(latest.current.targets); return true; }
  // 기능 : 같은 ID의 체크만 바꾸고 선택 당시 버전을 보존한다.
  function toggle(row: LedgerExpense) { if (!isCurrent() || !canEdit()) return false; const value = latest.current.targets; change(value.some(target => target.id === row.id) ? value.filter(target => target.id !== row.id) : [...value, { id: row.id, revision: row.revision }]); return true; }
  // 기능 : 전체 선택은 현재 표시 결과로 한정하고 이미 선택한 버전은 갱신하지 않는다.
  function all(rows: LedgerExpense[]) { if (!isCurrent() || !canEdit()) return false; const value = latest.current.targets; change(rows.every(row => value.some(target => target.id === row.id)) ? [] : rows.map(row => value.find(target => target.id === row.id) ?? { id: row.id, revision: row.revision })); return true; }
  // 기능 : 편집 취소·성공은 선택 모드와 대상 집합을 함께 종료한다.
  function cancel() { if (!isCurrent()) return false; latest.current = { active: false, targets: [], cycle: cycle + 1 }; setState(latest.current); return true; }
  return { active: state.active, targets: state.targets, start, toggle, all, cancel, isCurrent };
}
