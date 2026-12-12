import { ledgerError } from "../model/ledger-presentation";
import { statusLabels } from "../model/ledger-labels";
import { displayLedgerDate } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import { CalendarDays, Filter, Search } from "lucide-react";
import type { useExpenseFilters } from "../hooks/use-expense-filters";
import type { LedgerCategory } from "../model/bookkeeping-types";
import { expenseStatuses, type ExpenseFilters as Filters } from "../model/expense-filters";
import { expenseDateRange } from "../model/expense-date-range";
import { ledgerCurrencies, ledgerDay } from "../model/bookkeeping-values";
import { ExpenseRangePicker } from "./expense-range-picker";
// 기능 : 현재 조회의 즉시 적용 제어를 잠그고 필터 초안·닫기·확정 조건은 독립 유지한다.
export function ExpenseFilters({ form, categories, now }: { form: ReturnType<typeof useExpenseFilters>; categories: LedgerCategory[]; now: number }) {
  const { t, locale } = useLocale();
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null); const [calendar, setCalendar] = useState(false); const first = useRef<HTMLButtonElement>(null); const latest = useRef(form); latest.current = form;
  const errorId = useId(); const calendarLife = useRef({ open: false, cycle: 0 }); const calendarCycle = calendarLife.current.cycle;
  if (!form.open && calendar) { calendarLife.current = { open: false, cycle: calendarCycle + 1 }; setCalendar(false); }
  // 기능 : 달력은 실제 패널 방문과 열기 수명이 모두 현재일 때만 입력을 전달한다.
  function calendarCurrent() { return form.isCurrent() && calendarLife.current.open && calendarLife.current.cycle === calendarCycle; }
  // 기능 : 현재 열기의 날짜 진입점만 달력을 전환하고 이전 Toggle·Close 이벤트를 동기 폐기한다.
  function toggleCalendar() { if (!form.isCurrent() || !form.open || calendarLife.current.cycle !== calendarCycle) return; calendarLife.current = { open: !calendarLife.current.open, cycle: calendarCycle + 1 }; setCalendar(calendarLife.current.open); }
  // 기능 : 현재 달력을 먼저 닫고 날짜 입력의 클릭 확정을 이어 처리하여 URL 변경이 닫기·복귀를 삼키지 않게 한다.
  function closeCalendar(fromPointer = false) {
    if (!calendarCurrent()) return;
    const owner = document.activeElement;
    const applyDate = fromPointer && owner instanceof HTMLInputElement && !!owner.closest(".ledger-date-inputs");
    calendarLife.current = { open: false, cycle: calendarCycle + 1 }; setCalendar(false);
    if (fromPointer || owner === document.body || owner?.closest(".ledger-range-picker")) first.current?.focus();
    if (applyDate) form.apply();
  }
  // 기능 : 문자열 날짜는 UTC 표시로만 포맷하며 저장·필터 경계를 바꾸지 않는다.
  function displayDay(value: string) { return ledgerDay(value) ? displayLedgerDate(locale, value) : value; }
  // 기능 : 패널 첫 진입과 바깥 클릭 정리를 처리하고 조건 재조회 시 초점을 빼앗지 않는다.
  useEffect(function panelLifetime() { if (!form.open) return; if (document.activeElement === document.body || document.activeElement === trigger.current) first.current?.focus(); function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) latest.current.close(); } document.addEventListener("pointerdown", outside); return () => document.removeEventListener("pointerdown", outside); }, [form.open]);
  // 기능 : 읽기 중·오류의 즉시 선택을 비활성화하고 같은 ID 재선택은 다른 초안을 보존한다.
  function select(key: keyof Filters, label: string, options: { id: string; name: string }[]) { return <label>{label}<select disabled={!form.canApply} aria-label={t({ key: "ledger.filterLabel", values: { label } })} aria-describedby={form.error ? errorId : undefined} value={String(form.draft[key])} onChange={e => form.apply({ [key]: e.target.value })}><option value="">{t({ key: "ledger.select" })}</option>{options.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select>{form.draft[key] !== "" && <button className="ledger-filter-clear-value" type="button" disabled={!form.canApply} aria-label={t({ key: "ledger.clearFilterValue", values: { label } })} onClick={() => form.apply({ [key]: "" })}>×</button>}</label>; }
  // 기능 : 현재 패널의 실제 닫기 클릭·소유 초점만 Filters로 반환한다.
  function close(fromPointer = false) { const owner = document.activeElement; if (!form.close()) return; calendarLife.current = { open: false, cycle: calendarCycle + 1 }; setCalendar(false); if (fromPointer || owner === document.body || root.current?.contains(owner)) trigger.current?.focus(); }
  const f = form.applied;
  const activeStatus = expenseStatuses.find(status => status === f.status); const chips: { key: keyof Filters; label: string; value: string; category?: string }[] = [
    ...([['from', t({ key: "ledger.startDateChip" })], ['to', t({ key: "ledger.endDateChip" })], ['currency', t({ key: "ledger.currency" })], ['min', t({ key: "ledger.minAmountChip" })], ['max', t({ key: "ledger.maxAmountChip" })], ['search', t({ key: "ledger.search" })]] as [keyof Filters, string][]).filter(([key]) => f[key] !== '').map(([key, label]) => ({ key, label, value: key === 'from' || key === 'to' ? displayDay(String(f[key])) : String(f[key]) })),
    ...f.categories.map(id => ({ key: 'categories' as const, label: t({ key: "ledger.category" }), value: categories.find(row => row.id === id)?.name ?? t({ key: "ledger.unknownCategory" }), category: id })),
    ...(activeStatus ? [{ key: 'status' as const, label: t({ key: "ledger.status" }), value: t({ key: statusLabels[activeStatus] }) }] : []),
    ...(f.client ? [{ key: 'client' as const, label: t({ key: "ledger.client" }), value: form.choices.data?.clients.find(row => row.id === f.client)?.name ?? "—" }] : []), ...(f.project ? [{ key: 'project' as const, label: t({ key: "ledger.project" }), value: form.choices.data?.projects.find(row => row.id === f.project)?.name ?? "—" }] : []), ...(f.receipt ? [{ key: 'receipt' as const, label: t({ key: "ledger.receiptChip" }), value: f.receipt === 'yes' ? t({ key: "ledger.yes" }) : t({ key: "ledger.no" }) }] : []),
  ];
  return <div ref={root} className="ledger-filter-host" onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={event => { if (!form.isCurrent()) return; if (event.key === "Escape") { event.preventDefault(); if (calendar) closeCalendar(); else close(); } if (event.key === "Enter") { if (form.composing.current || event.nativeEvent.isComposing || event.keyCode === 229) { event.preventDefault(); form.blockComposition(); } else if (event.target instanceof HTMLInputElement) { event.preventDefault(); form.apply(); } } }}>
    <div className="ledger-filter-top"><div className="ledger-expense-search"><Search size={20} aria-hidden="true" /><input aria-describedby={form.error ? errorId : undefined} aria-label={t({ key: "ledger.searchExpense" })} maxLength={200} placeholder={t({ key: "ledger.searchExpense" })} value={form.draft.search} onChange={e => form.change({ search: e.target.value })} onBlur={event => { if (!event?.relatedTarget?.closest("[data-expense-search-submit]")) form.apply(); }} /><button type="button" data-expense-search-submit disabled={!form.canApply} onClick={() => form.apply()}>{t({ key: "ledger.search" })}</button></div><button ref={trigger} aria-expanded={form.open} onClick={() => { if (form.toggle()) { calendarLife.current = { open: false, cycle: calendarCycle + 1 }; setCalendar(false); } }}><Filter size={18} /> Filters</button></div>
    {form.open && <div className="ledger-filter-panel" role="region" aria-label={t({ key: "ledger.filterPanel" })}><div className="ledger-filter-grid"><label>{t({ key: "ledger.period" })}<button ref={first} type="button" aria-expanded={calendar} onClick={toggleCalendar}><CalendarDays size={20} aria-hidden="true" />{displayDay(form.draft.from) || t({ key: "ledger.startDate" })} → {displayDay(form.draft.to) || t({ key: "ledger.endDate" })}</button></label>
      {select("status", t({ key: "ledger.status" }), expenseStatuses.map(name => ({ id: name, name: t({ key: statusLabels[name] }) })))}
      <label>{t({ key: "ledger.category" })}<select disabled={!form.canApply} aria-describedby={form.error ? errorId : undefined} aria-label={t({ key: "ledger.filterLabel", values: { label: t({ key: "ledger.category" }) } })} value="" onChange={e => { if (e.target.value && !form.draft.categories.includes(e.target.value)) form.apply({ categories: [...form.draft.categories, e.target.value] }); }}><option value="">{t({ key: "ledger.select" })}</option>{categories.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select><span className="ledger-category-selection">{form.draft.categories.map(id => <button key={id} type="button" disabled={!form.canApply} onClick={() => form.apply({ categories: form.draft.categories.filter(value => value !== id) })}>{categories.find(row => row.id === id)?.name ?? t({ key: "ledger.unknownCategory" })} ×</button>)}{form.draft.categories.length > 0 && <button type="button" disabled={!form.canApply} aria-label={t({ key: "ledger.clearFilterValue", values: { label: t({ key: "ledger.category" }) } })} onClick={() => form.apply({ categories: [] })}>×</button>}</span></label>
      {select("client", t({ key: "ledger.client" }), form.choices.data?.clients ?? [])}{select("currency", t({ key: "ledger.currency" }), ledgerCurrencies.map(name => ({ id: name, name })))}{select("project", t({ key: "ledger.project" }), (form.choices.data?.projects ?? []).filter(row => !form.draft.client || row.clientId === form.draft.client))}
      <div className="ledger-filter-amounts">{([['min', t({ key: "ledger.minAmount" })], ['max', t({ key: "ledger.maxAmount" })]] as const).map(([key, label]) => <label key={key}>{label}<input aria-label={t({ key: "ledger.filterLabel", values: { label } })} aria-describedby={form.error ? errorId : undefined} inputMode="decimal" placeholder="0.00" value={form.draft[key]} onChange={e => form.change({ [key]: e.target.value })} onBlur={() => form.apply()} /></label>)}</div>{select("receipt", t({ key: "ledger.receiptFilter" }), [{ id: "yes", name: t({ key: "ledger.yes" }) }, { id: "no", name: t({ key: "ledger.no" }) }])}</div>
      {calendar && <ExpenseRangePicker errorId={form.error ? errorId : undefined} disabled={!form.canApply} from={form.draft.from} to={form.draft.to} now={now} onChange={patch => { if (calendarCurrent()) form.change(patch); }} onApply={patch => { if (calendarCurrent()) form.apply(patch); }} onPreset={label => { if (calendarCurrent()) form.apply(expenseDateRange(label, now)); }} onClose={closeCalendar} />}
      {form.error && <p id={errorId} role="alert">{ledgerError(locale, form.error)}</p>}<button type="button" className="ledger-filter-close" onClick={event => close(event.detail > 0)}>{t({ key: "ledger.closeFilters" })}</button>
    </div>}
    {!form.open && form.error && <p id={errorId} role="alert">{ledgerError(locale, form.error)}</p>}
    <div className="ledger-filter-chips">{chips.map(chip => <button key={`${chip.key}:${chip.category ?? ""}`} aria-label={t({ key: "ledger.removeFilter", values: { label: chip.label, value: chip.category ? ` ${chip.value}` : "" } })} onClick={() => form.remove(chip.key, chip.category)}><small>{chip.label}</small> {chip.value} ×</button>)}{chips.length > 0 && <button onClick={form.clear}>{t({ key: "ledger.clearFilters" })}</button>}</div>
  </div>;
}
