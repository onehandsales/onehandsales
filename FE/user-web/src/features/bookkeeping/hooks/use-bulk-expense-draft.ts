import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import type { BulkExpenseInput, ExpenseTarget } from "../model/bookkeeping-types";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
// 기능 : 분류 변경 초안과 최초 선택/저장 의도를 모달 수명으로 고정한다.
export function useBulkExpenseDraft(scope: PreviewScope, targets: ExpenseTarget[], onSaved: (count: number) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const mutation = useBookkeepingMutation(); const [selection] = useState(() => structuredClone(targets)); const [personal, setPersonal] = useState(false); const [category, setCategory] = useState(""); const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<BulkExpenseInput | null>(null); const composing = useRef(false);
  // 기능 : 동일 선택은 다른 입력을 보존하며 실제 저장 시도 후 변경은 잠근다.
  function changeKind(value: boolean) { if (!attempted.current) { setPersonal(value); mutation.setError(""); } }
  // 기능 : 빈 선택/명시적 지우기/새 ID를 서로 다른 초안 값으로 유지한다.
  function changeCategory(value: string) { if (!attempted.current) { setCategory(value); mutation.setError(""); } }
  // 기능 : 모든 저장 ID 재조회까지 확인하여 부분 성공 안내를 만들지 않는다.
  async function submit() {
    if (composing.current || mutation.pending) return; if (!personal && !category) { mutation.setError("Choose a category, or explicitly clear the category. Current values are unchanged."); return; }
    attempted.current ??= { targets: selection, personal, categoryId: category === "__clear" || personal ? null : category };
    const command = attempted.current; const result = await mutation.run(async signal => { const saved = await store.bulkExpenses(scope, command, intent, signal); const data = await store.read(scope, signal); if (!saved.every(row => data.expenses.some(value => value.id === row.id && value.revision === row.revision && value.categoryId === row.categoryId))) throw new Error("Updated expenses could not be reloaded. Retry the same request."); return saved.length; }); if (result !== undefined) onSaved(result);
  }
  // 기능 : 닫기는 하위 초안/요청만 폐기하고 상위 선택은 그대로 둔다.
  function close() { mutation.cancel(); onClose(); }
  return { selection, personal, category, changeKind, changeCategory, submit, close, mutation, composing, locked: attempted.current !== null };
}
