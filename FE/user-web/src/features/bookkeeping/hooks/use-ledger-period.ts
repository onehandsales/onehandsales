import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ledgerCurrencies, ledgerDay, ledgerPeriod } from "../model/bookkeeping-values";
import type { LedgerPeriod } from "../model/bookkeeping-types";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
// 기능 : 기간 초안·제출 의도·조합 수명을 방문과 분리하여 현재 입력만 확정한다.
export function useLedgerPeriod(value: LedgerPeriod, onApply: (value: LedgerPeriod) => void, current?: () => boolean) {
  const entry = useBookkeepingEntry(), [draft, setDraft] = useState(value), latest = useRef(value), [error, setError] = useState<keyof LedgerPeriod | null>(null);
  const live = useRef(true), submitted = useRef(false), composing = useRef(false), settling = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 기능 : 닫힌 입력·이전 방문·이미 확정한 제출의 제어를 동기 거부한다.
  function active() { return live.current && entry.isCurrent() && !submitted.current && (current?.() ?? true); }
  // 기능 : 연속 입력은 최신 초안에 합치며 오류를 지운다.
  function update<K extends keyof LedgerPeriod>(field: K, next: LedgerPeriod[K]) { if (!active()) return; latest.current = { ...latest.current, [field]: next }; setDraft(latest.current); setError(null); }
  // 기능 : 조합을 시작할 때 이전 종료 예약을 취소한다.
  function compositionStart() { if (!active()) return; if (timer.current !== null) clearTimeout(timer.current); timer.current = null; settling.current = false; composing.current = true; }
  // 기능 : 조합 종료와 같은 이벤트 구간의 Enter를 보류하고 다음 의도부터 허용한다.
  function deferEnter() { if (!active()) return; if (timer.current !== null) clearTimeout(timer.current); settling.current = true; timer.current = setTimeout(() => { timer.current = null; settling.current = false; }, 0); }
  // 기능 : 실제 조합 종료 뒤 한 이벤트 구간만 제출을 보류한다.
  function compositionEnd() { if (!active()) return; composing.current = false; deferEnter(); }
  // 기능 : 229와 네이티브 조합 Enter가 같은 구간의 암묵 제출로 이어지지 않게 한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229 || composing.current || settling.current)) { event.preventDefault(); deferEnter(); } }
  // 기능 : 첫 유효 입력을 복사해 한 번 확정하고 오류 시 첫 잘못된 필드를 반환한다.
  function submit() {
    if (!active() || composing.current || settling.current) return null;
    const snapshot = { ...latest.current };
    const invalid = !ledgerDay(snapshot.from) ? "from" : !ledgerDay(snapshot.to) || snapshot.from > snapshot.to ? "to" : !ledgerCurrencies.includes(snapshot.currency) ? "currency" : null;
    if (invalid) { setError(invalid); return invalid; }
    submitted.current = true; onApply(ledgerPeriod(snapshot)); return null;
  }
  // 기능 : StrictMode 재설정과 닫기에서 조합 예약·초안 제어를 정리한다.
  useEffect(function lifetime() { live.current = true; return () => { live.current = false; if (timer.current !== null) clearTimeout(timer.current); timer.current = null; composing.current = false; settling.current = false; }; }, []);
  return { draft, error, update, submit, compositionStart, compositionEnd, keyDown };
}
