import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
// 기능 : 삭제 대상과 최초 의도를 고정하고 삭제 후 실제 ID의 부재를 확인한다.
export function useIncomeDelete(scope: PreviewScope, row: LedgerIncome, onDeleted: (id: string) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const mutation = useBookkeepingMutation(); const [intent] = useState(() => crypto.randomUUID()); const [target] = useState(row.id); const composing = useRef(false);
  // 기능 : 동일 수기 수입만 삭제하며 조회 실패 재시도도 같은 삭제 결과를 확인한다.
  async function submit() { if (composing.current || mutation.pending) return; const id = await mutation.run(async signal => { const removed = await store.deleteIncome(scope, target, intent, signal); if ((await store.read(scope, signal)).incomes.some(value => value.id === removed)) throw new Error("Income is still present. Retry this request."); return removed; }); if (id) onDeleted(id); }
  // 기능 : 삭제 확정 전 닫기는 요청을 취소하고 저장된 수입을 보존한다.
  function close() { mutation.cancel(); onClose(); }
  return { mutation, submit, close, composing };
}
