import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
// 기능 : 삭제 대상과 의도를 확인창 수명에 고정하고 같은 ID 부재를 확인한다.
export function useIncomeDelete(scope: PreviewScope, row: LedgerIncome, onDeleted: (id: string) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const entry = useBookkeepingEntry(); const mutation = useBookkeepingMutation(entry);
  const [intent] = useState(() => crypto.randomUUID()); const [target] = useState(row.id);
  const visit = useMemo(() => ({ key: entry.key, closed: false }), [entry.key]); const composing = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 기능 : 이전 확인창과 실제 이탈 직후의 요청·취소를 거부한다.
  function isCurrent() { return !visit.closed && entry.isCurrent(); }
  // 기능 : 조합 예약을 이탈·StrictMode 정리에서 폐기한다.
  useEffect(function lifetime() { return () => { if (timer.current !== null) clearTimeout(timer.current); composing.current = false; }; }, [entry.key]);
  // 기능 : 연속 조합 시작은 이전 종료 예약을 무효화한다.
  function compositionStart() { if (!isCurrent()) return; if (timer.current !== null) clearTimeout(timer.current); composing.current = true; }
  // 기능 : 조합 종료와 같은 구간의 암묵적 제출을 차단한다.
  function compositionEnd() { if (!isCurrent()) return; if (timer.current !== null) clearTimeout(timer.current); timer.current = setTimeout(() => { timer.current = null; if (isCurrent()) composing.current = false; }, 0); }
  // 기능 : IME Enter와 keyCode229 직후 제출을 다음 유효 의도와 분리한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); if (!composing.current) { compositionStart(); compositionEnd(); } } }
  // 기능 : 동기 중복 잠금과 같은 삭제 의도의 재조회로 늦은 완료·부분 안내를 차단한다.
  async function submit() { if (!isCurrent() || composing.current || mutation.isPending()) return; const id = await mutation.run(async signal => { const removed = await store.deleteIncome(scope, target, intent, signal); if ((await store.read(scope, signal)).incomes.some(value => value.id === removed)) throw new Error("Income is still present. Retry this request."); return removed; }); if (id && isCurrent()) { visit.closed = true; onDeleted(id); } }
  // 기능 : 현재 확인창의 미완료 요청만 취소하고 새 확인창을 보존한다.
  function close() { if (!isCurrent()) return; visit.closed = true; mutation.cancel(); onClose(); }
  return { mutation, submit, close, compositionStart, compositionEnd, keyDown };
}
