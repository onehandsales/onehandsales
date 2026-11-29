import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { incomeValues, type IncomeDraft } from "../model/income-values";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
// 기능 : 수기 수입 초안과 재시도 의도를 소유하고 저장 ID 재조회 후에만 성공을 전달한다.
export function useIncomeDraft(scope: PreviewScope, onSaved: (row: LedgerIncome) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const mutation = useBookkeepingMutation(); const [draft, setDraft] = useState(store.initialIncomeDraft);
  const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<IncomeDraft | null>(null); const composing = useRef(false);
  // 기능 : 초기 실패 이후에는 최초 입력을 유지하고 새 입력은 취소 후 별도 의도로 받는다.
  function change(patch: Partial<IncomeDraft>) { if (mutation.pending || attempted.current) return; setDraft(value => ({ ...value, ...patch })); mutation.setError(""); }
  // 기능 : IME·중복 제출을 차단하고 저장된 실제 수입 ID를 읽어 확인한다.
  async function submit() {
    if (composing.current || mutation.pending) return;
    try { if (!attempted.current) { incomeValues(draft); attempted.current = { ...draft }; } } catch (reason) { mutation.setError((reason as Error).message); return; }
    const input = attempted.current;
    const row = await mutation.run(async signal => { const saved = await store.createIncome(scope, input, intent, signal); const data = await store.read(scope, signal); const found = data.incomes.find(value => value.id === saved.id); if (!found) throw new Error("Saved income is no longer available. Close and reload the list."); return found; });
    if (row) onSaved(row);
  }
  // 기능 : 취소·이탈은 아직 저장되지 않은 요청과 입력을 폐기한다.
  function close() { mutation.cancel(); onClose(); }
  return { draft, change, submit, close, mutation, composing, locked: attempted.current !== null };
}
