import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { IncomeValidationError, incomeValues, type IncomeDraft } from "../model/income-values";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
// 기능 : 방문별 수기 초안·첫 제출·오류 초점을 소유하고 실제 저장 ID 재조회 후 성공을 전달한다.
export function useIncomeDraft(scope: PreviewScope, onSaved: (row: LedgerIncome) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const entry = useBookkeepingEntry(); const mutation = useBookkeepingMutation(entry);
  const [draft, setDraft] = useState(store.initialIncomeDraft); const latest = useRef(draft);
  const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<IncomeDraft | null>(null);
  const visit = useMemo(() => ({ closed: false, key: entry.key }), [entry.key]); const composing = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const element = useRef<HTMLFormElement>(null); const [invalid, setInvalid] = useState<keyof IncomeDraft | null>(null);
  // 기능 : 닫기와 실제 이력·범위 변경 직후 이전 입력·완료를 차단한다.
  function isCurrent() { return !visit.closed && entry.isCurrent(); }
  // 기능 : 유효 제출 후 잠금은 렌더 전 입력·달력에도 적용한다.
  function canEdit() { return isCurrent() && !attempted.current && !mutation.isPending(); }
  // 기능 : 조합 예약을 이탈·StrictMode 정리에서 폐기한다.
  useEffect(function lifetime() { return () => { if (timer.current !== null) clearTimeout(timer.current); composing.current = false; }; }, [entry.key]);
  // 기능 : 연속 조합 시작은 이전 종료 예약을 무효화한다.
  function compositionStart() { if (!isCurrent()) return; if (timer.current !== null) clearTimeout(timer.current); composing.current = true; }
  // 기능 : 조합 종료와 같은 구간의 암묵적 제출을 차단한다.
  function compositionEnd() { if (!isCurrent()) return; if (timer.current !== null) clearTimeout(timer.current); timer.current = setTimeout(() => { timer.current = null; if (isCurrent()) composing.current = false; }, 0); }
  // 기능 : IME Enter와 keyCode229 직후 제출을 다음 유효 의도와 분리한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); if (!composing.current) { compositionStart(); compositionEnd(); } } }
  // 기능 : 연속 입력을 동기 초안에 병합하고 검증 실패만 수정 가능하게 유지한다.
  function change(patch: Partial<IncomeDraft>) { if (!canEdit()) return; latest.current = { ...latest.current, ...patch }; setDraft(latest.current); setInvalid(null); mutation.setError(""); }
  // 기능 : 첫 유효 입력을 고정하고 같은 ID 재조회 실패는 동일 저장 의도로 재시도한다.
  async function submit() {
    if (!isCurrent() || composing.current || mutation.isPending()) return;
    try { if (!attempted.current) { incomeValues(latest.current); attempted.current = { ...latest.current }; } }
    catch (reason) { mutation.setError((reason as Error).message); if (reason instanceof IncomeValidationError) { setInvalid(reason.field); element.current?.querySelector<HTMLElement>(`[data-income-field="${reason.field}"]`)?.focus(); } return; }
    const input = attempted.current;
    const row = await mutation.run(async signal => { const saved = await store.createIncome(scope, input, intent, signal); const data = await store.read(scope, signal); const found = data.incomes.find(value => value.id === saved.id); if (!found) throw new Error("Saved income is no longer available. Close and reload the list."); return found; });
    if (row && isCurrent()) { visit.closed = true; onSaved(row); }
  }
  // 기능 : 현재 폼의 취소만 요청·초안을 폐기하고 재열린 폼은 보존한다.
  function close() { if (!isCurrent()) return; visit.closed = true; mutation.cancel(); onClose(); }
  return { draft, change, submit, close, mutation, compositionStart, compositionEnd, keyDown, canEdit, element, invalid, locked: attempted.current !== null };
}
