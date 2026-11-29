import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { categoryValues } from "../model/bookkeeping-values";
import type { CategoryDraft, LedgerCategory } from "../model/bookkeeping-types";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
// 기능 : 분류 초안은 Save에서 검증하고 유효한 첫 실패 입력과 의도를 재시도까지 고정한다.
export function useCategoryDraft(scope: PreviewScope, onSaved: (row: LedgerCategory) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const mutation = useBookkeepingMutation(); const [draft, setDraft] = useState<CategoryDraft>({ name: "", color: "" });
  const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<CategoryDraft | null>(null); const composing = useRef(false);
  // 기능 : 입력 오류는 새 입력에서 지우되 저장 실패의 고정 입력은 변경하지 않는다.
  function change(patch: Partial<CategoryDraft>) { if (!attempted.current) { setDraft(value => ({ ...value, ...patch })); mutation.setError(""); } }
  // 기능 : 저장 ID의 재조회까지 확인하고 성공 콜백을 호출한다.
  async function submit() {
    if (composing.current) return;
    try { attempted.current ??= categoryValues(draft); } catch (reason) { mutation.setError((reason as Error).message); return; }
    const captured = attempted.current;
    const result = await mutation.run(async signal => { const saved = await store.createCategory(scope, captured, intent, signal); const data = await store.read(scope, signal); const found = data.categories.find(row => row.id === saved.id); if (!found) throw new Error("Saved category could not be reloaded. Retry the same request."); return found; });
    if (result) onSaved(result);
  }
  // 기능 : 취소는 초안과 아직 완료되지 않은 요청을 폐기한다.
  function close() { mutation.cancel(); onClose(); }
  return { draft, change, submit, close, composing, mutation, locked: attempted.current !== null };
}
