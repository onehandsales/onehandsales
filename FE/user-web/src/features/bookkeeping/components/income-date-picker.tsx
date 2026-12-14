import { displayLedgerDate, ledgerMonthLabel, ledgerWeekdays } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {  ledgerDay } from "../model/bookkeeping-values";
// 기능 : 단일 달력의 열기 수명·부모 초안 잠금·초점 소유권을 날짜 문자열과 분리한다.
export function IncomeDatePicker({ value, onChange, canEdit, invalid, errorId }: { value: string; onChange(day: string): void; canEdit(): boolean; invalid: boolean; errorId: string }) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false); const [month, setMonth] = useState(value.slice(0, 7)); const trigger = useRef<HTMLButtonElement>(null); const root = useRef<HTMLDivElement>(null);
  const life = useRef({ open: false, cycle: 0 }); const cycle = life.current.cycle;
  const date = new Date(`${month}-01T00:00:00Z`), first = date.getUTCDay(), count = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  // 기능 : 이전 달력의 날짜·닫기·월 이동은 재열린 달력에 적용하지 않는다.
  function current() { return canEdit() && life.current.open && cycle === life.current.cycle; }
  // 기능 : 현재 달력의 연속 월 이동을 최신 월에 누적하고 지원 연도 경계를 보존한다.
  function move(delta: number) { if (!current()) return; setMonth(previous => { const next = new Date(`${previous}-01T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + delta); return next.getUTCFullYear() >= 1900 && next.getUTCFullYear() <= 2100 ? next.toISOString().slice(0, 7) : previous; }); }
  // 기능 : 현재 달력만 닫고 달력이 소유한 초점만 날짜 버튼으로 돌린다.
  function close() { if (!current()) return; const owned = document.activeElement === document.body || root.current?.contains(document.activeElement); life.current = { open: false, cycle: cycle + 1 }; setOpen(false); if (owned) trigger.current?.focus(); }
  // 기능 : 각 열기를 새 수명으로 구분하고 직접 입력한 유효 월을 표시한다.
  function toggle() { if (!canEdit() || cycle !== life.current.cycle) return; if (life.current.open) { close(); return; } if (ledgerDay(value)) setMonth(value.slice(0, 7)); life.current = { open: true, cycle: cycle + 1 }; trigger.current?.focus(); setOpen(true); }
  // 기능 : 바깥 클릭은 달력만 닫으며 새 초점 이동을 방해하지 않는다.
  useEffect(function outside() { if (!open) return; function dismiss(event: PointerEvent) { if (cycle === life.current.cycle && !root.current?.contains(event.target as Node)) { life.current = { open: false, cycle: cycle + 1 }; setOpen(false); } } document.addEventListener("pointerdown", dismiss); return () => document.removeEventListener("pointerdown", dismiss); }, [open, cycle]);
  return <div ref={root} className="ledger-income-date" onKeyDown={event => { if (event.key === "Escape" && current()) { event.preventDefault(); event.stopPropagation(); close(); } }}><label>{t({ key: "ledger.date" })}<input data-income-field="day" aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined} aria-label={t({ key: "ledger.incomeDate" })} placeholder="YYYY-MM-DD" value={value} onChange={event => { if (canEdit()) onChange(event.target.value); }} /></label><button ref={trigger} type="button" aria-label={t({ key: "ledger.chooseIncomeDate" })} aria-expanded={open} onClick={toggle}>{ledgerDay(value) ? displayLedgerDate(locale, value) : t({ key: "ledger.chooseDate" })} <CalendarDays size={16} aria-hidden="true" /></button>{open && <div className="ledger-income-calendar"><div className="ledger-calendar-nav"><button type="button" aria-label={t({ key: "ledger.prevIncomeMonth" })} disabled={month === "1900-01"} onClick={() => move(-1)}>‹</button><strong>{ledgerMonthLabel(locale, date)}</strong><button type="button" aria-label={t({ key: "ledger.nextIncomeMonth" })} disabled={month === "2100-12"} onClick={() => move(1)}>›</button></div><div className="ledger-calendar-grid">{ledgerWeekdays(locale).map((day, index) => <span key={index}>{day}</span>)}{Array.from({ length: first }, (_, i) => <span key={`blank-${i}`} />)}{Array.from({ length: count }, (_, i) => { const day = `${month}-${String(i + 1).padStart(2, "0")}`; return <button key={day} type="button" aria-label={day} aria-pressed={day === value} onClick={() => { if (!current()) return; onChange(day); close(); }}>{i + 1}</button>; })}</div><button type="button" onClick={close}>{t({ key: "ledger.closeCalendar" })}</button></div>}</div>;
}
