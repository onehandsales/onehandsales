import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import type { BulkExpenseInput, ExpenseTarget } from "../model/bookkeeping-types";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
// 기능 : 분류 변경 초안과 최초 선택/저장 의도를 모달 수명으로 고정한다.
export function useBulkExpenseDraft(scope: PreviewScope, targets: ExpenseTarget[], onSaved: (count: number) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const entry = useBookkeepingEntry(); const mutation = useBookkeepingMutation(entry); const [selection] = useState(() => structuredClone(targets));
  const [draft, setDraft] = useState({ personal: false, category: "" }); const latest = useRef(draft); const { personal, category } = draft;
  const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<BulkExpenseInput | null>(null); const composing = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visit = useMemo(() => ({ key: entry.key, closed: false }), [entry.key]); const categoryInput = useRef<HTMLSelectElement>(null); const [invalid, setInvalid] = useState(false);
  // 기능 : 실제 방문 이탈과 동기 닫기 뒤의 이전 입력·제출·완료를 거부한다.
  function isCurrent() { return !visit.closed && entry.isCurrent(); }
  // 기능 : 조합 종료 예약과 조합 상태를 이탈·StrictMode 정리에서 폐기한다.
  useEffect(function lifetime() { return () => { if (timer.current !== null) clearTimeout(timer.current); composing.current = false; }; }, [entry.key]);
  // 기능 : 같은 구간의 입력을 최신 초안에 병합하고 첫 제출 이후에는 잠근다.
  function change(patch: Partial<typeof draft>) { if (!isCurrent() || attempted.current || mutation.isPending()) return; latest.current = { ...latest.current, ...patch }; setDraft(latest.current); setInvalid(false); mutation.setError(""); }
  // 기능 : 동일 선택은 다른 입력을 보존하며 실제 저장 시도 후 변경은 잠근다.
  function changeKind(value: boolean) { change({ personal: value }); }
  // 기능 : 빈 선택/명시적 지우기/새 ID를 서로 다른 초안 값으로 유지한다.
  function changeCategory(value: string) { change({ category: value }); }
  // 기능 : 새 조합은 이전 종료 예약을 무효화한다.
  function compositionStart() { if (!isCurrent()) return; if (timer.current !== null) clearTimeout(timer.current); composing.current = true; }
  // 기능 : 조합 종료와 같은 구간의 암묵적 제출을 막는다.
  function compositionEnd() { if (!isCurrent()) return; if (timer.current !== null) clearTimeout(timer.current); timer.current = setTimeout(() => { timer.current = null; if (isCurrent()) composing.current = false; }, 0); }
  // 기능 : 조합 Enter와 keyCode229 뒤에 이어지는 제출을 차단한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); if (!composing.current) { compositionStart(); compositionEnd(); } } }
  // 기능 : 모든 저장 ID 재조회까지 확인하여 부분 성공 안내를 만들지 않는다.
  async function submit() {
    if (!isCurrent() || composing.current || mutation.isPending()) return; const current = latest.current;
    if (!attempted.current && !current.personal && !current.category) { setInvalid(true); mutation.setError("Choose a category, or explicitly clear the category. Current values are unchanged."); categoryInput.current?.focus(); return; }
    attempted.current ??= { targets: selection, personal: current.personal, categoryId: current.category === "__clear" || current.personal ? null : current.category };
    const command = attempted.current; const result = await mutation.run(async signal => { const saved = await store.bulkExpenses(scope, command, intent, signal); const data = await store.read(scope, signal); if (!saved.every(row => data.expenses.some(value => value.id === row.id && value.revision === row.revision && value.categoryId === row.categoryId && value.personal === row.personal))) throw new Error("Updated expenses could not be reloaded. Retry the same request."); return saved.length; }); if (result !== undefined && isCurrent()) { visit.closed = true; onSaved(result); }
  }
  // 기능 : 닫기는 하위 초안/요청만 폐기하고 상위 선택은 그대로 둔다.
  function close() { if (!isCurrent()) return; visit.closed = true; mutation.cancel(); onClose(); }
  return { selection, personal, category, changeKind, changeCategory, submit, close, mutation, compositionStart, compositionEnd, keyDown, categoryInput, invalid, locked: attempted.current !== null };
}
