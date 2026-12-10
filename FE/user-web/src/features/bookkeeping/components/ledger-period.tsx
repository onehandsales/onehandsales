import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select-field";
import { useLocale } from "@/lib/i18n/use-locale";
import { useId, useRef, type FormEvent } from "react";
import type { LedgerCurrency, LedgerPeriod as Period } from "../model/bookkeeping-types";
import { ledgerCurrencies } from "../model/bookkeeping-values";
import { useLedgerPeriod } from "../hooks/use-ledger-period";
// 기능 : 확정 기간과 입력 초안을 구분하고 첫 오류의 설명·초점을 연결한다.
export function LedgerPeriod({ value, onApply, current }: { value: Period; onApply(value: Period): void; current?: () => boolean }) {
  const { t } = useLocale();
  const form = useLedgerPeriod(value, onApply, current), errorId = useId(), element = useRef<HTMLFormElement>(null);
  // 기능 : 유효한 현재 제출만 확정하며 검증 오류는 해당 입력으로 안내한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const invalid = form.submit(); if (invalid) element.current?.querySelector<HTMLElement>(`[name="${invalid}"]`)?.focus(); }
  return <form ref={element} className="ledger-period" onSubmit={submit} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}>
    <Field label={{ key: "dash.from" }} name="from" aria-label={t({ key: "dash.ledgerFrom" })} placeholder="YYYY-MM-DD" aria-invalid={form.error === "from" || undefined} aria-describedby={form.error === "from" ? errorId : undefined} value={form.draft.from} onChange={event => form.update("from", event.target.value)} /><span>→</span><Field label={{ key: "dash.to" }} name="to" aria-label={t({ key: "dash.ledgerTo" })} placeholder="YYYY-MM-DD" aria-invalid={form.error === "to" || undefined} aria-describedby={form.error === "to" ? errorId : undefined} value={form.draft.to} onChange={event => form.update("to", event.target.value)} />
    <SelectField label={{ key: "dash.currency" }} name="currency" aria-label={t({ key: "dash.ledgerCurrency" })} aria-invalid={form.error === "currency" || undefined} aria-describedby={form.error === "currency" ? errorId : undefined} value={form.draft.currency} onChange={event => form.update("currency", event.target.value as LedgerCurrency)}>{ledgerCurrencies.map(currency => <option key={currency}>{currency}</option>)}</SelectField><Button type="submit" variant="secondary">{t({ key: "dash.applyLedger" })}</Button>{form.error && <p id={errorId} role="alert">{t({ key: "dash.ledgerPeriodError" })}</p>}
  </form>;
}
