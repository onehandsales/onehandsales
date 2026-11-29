import { useRef, useState } from "react";
import type { LedgerCurrency, LedgerPeriod as Period } from "../model/bookkeeping-types";
import { ledgerCurrencies, ledgerPeriod } from "../model/bookkeeping-values";
// 기능 : 입력 중 기간을 적용된 조회와 분리하고 잘못된 날짜를 저장하지 않는다.
export function LedgerPeriod({ value, onApply }: { value: Period; onApply(value: Period): void }) {
  const [draft, setDraft] = useState(value); const [error, setError] = useState(""); const composing = useRef(false);
  // 기능 : 날짜 검증 성공에서만 URL 조회 조건을 바꾼다.
  function submit() { if (composing.current) return; try { onApply(ledgerPeriod(draft)); setError(""); } catch (reason) { setError((reason as Error).message); } }
  return <form className="ledger-period" onSubmit={event => { event.preventDefault(); submit(); }} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) event.preventDefault(); }}>
    <label>From<input aria-label="Bookkeeping from" placeholder="YYYY-MM-DD" value={draft.from} onChange={event => { setDraft({ ...draft, from: event.target.value }); setError(""); }} /></label><span>→</span><label>To<input aria-label="Bookkeeping to" placeholder="YYYY-MM-DD" value={draft.to} onChange={event => { setDraft({ ...draft, to: event.target.value }); setError(""); }} /></label>
    <label>Currency<select aria-label="Bookkeeping currency" value={draft.currency} onChange={event => setDraft({ ...draft, currency: event.target.value as LedgerCurrency })}>{ledgerCurrencies.map(currency => <option key={currency}>{currency}</option>)}</select></label><button type="submit">Apply period</button>{error && <p role="alert">{error}</p>}
  </form>;
}
