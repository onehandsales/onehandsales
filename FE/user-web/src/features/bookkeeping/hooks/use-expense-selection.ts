import { useState } from "react";
import type { ExpenseTarget, LedgerExpense } from "../model/bookkeeping-types";
// 기능 : 선택 시점 ID와 revision을 보존하며 표시 순서를 저장 대상으로 사용하지 않는다.
export function useExpenseSelection() {
  const [active, setActive] = useState(false); const [targets, setTargets] = useState<ExpenseTarget[]>([]);
  // 기능 : 선택 모드를 열되 이전 선택을 임의로 추가하지 않는다.
  function start() { setActive(true); }
  // 기능 : 같은 ID의 체크만 바꾸고 선택 당시 버전을 보존한다.
  function toggle(row: LedgerExpense) { setActive(true); setTargets(value => value.some(target => target.id === row.id) ? value.filter(target => target.id !== row.id) : [...value, { id: row.id, revision: row.revision }]); }
  // 기능 : 전체 선택은 현재 표시 결과로 한정하고 이미 선택한 버전은 갱신하지 않는다.
  function all(rows: LedgerExpense[]) { setActive(true); setTargets(value => rows.every(row => value.some(target => target.id === row.id)) ? [] : rows.map(row => value.find(target => target.id === row.id) ?? { id: row.id, revision: row.revision })); }
  // 기능 : 편집 취소·성공은 선택 모드와 대상 집합을 함께 종료한다.
  function cancel() { setActive(false); setTargets([]); }
  return { active, targets, start, toggle, all, cancel };
}
