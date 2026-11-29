import { useEffect, useRef, useState } from "react";
import { Filter, Search } from "lucide-react";
import type { useExpenseFilters } from "../hooks/use-expense-filters";
import type { LedgerCategory } from "../model/bookkeeping-types";
import { expenseStatuses, type ExpenseFilters as Filters } from "../model/expense-filters";
import { expenseDateRange } from "../model/expense-date-range";
import { ledgerCurrencies } from "../model/bookkeeping-values";
import { ExpenseRangePicker } from "./expense-range-picker";
// 기능 : 필터 패널·칩·키보드 진입을 표시하며 확정 조건과 열림 상태를 분리한다.
export function ExpenseFilters({ form, categories, now }: { form: ReturnType<typeof useExpenseFilters>; categories: LedgerCategory[]; now: number }) {
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null); const [calendar, setCalendar] = useState(false); const first = useRef<HTMLButtonElement>(null); const latest = useRef(form); latest.current = form;
  // 기능 : 패널 첫 진입과 바깥 클릭 정리를 처리하고 조건 재조회 시 초점을 빼앗지 않는다.
  useEffect(function panelLifetime() { if (!form.open) return; first.current?.focus(); function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) latest.current.close(); } document.addEventListener("pointerdown", outside); return () => document.removeEventListener("pointerdown", outside); }, [form.open]);
  // 기능 : 선택 필드는 즉시 확정하되 같은 ID 재선택은 다른 입력을 보존한다.
  function select(key: keyof Filters, label: string, options: { id: string; name: string }[]) { return <label>{label}<select aria-label={`Expense filter ${label}`} value={String(form.draft[key])} onChange={e => form.apply({ [key]: e.target.value })}><option value="">Select...</option>{options.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>; }
  // 기능 : 닫기 후 실제 Filters 버튼에 초점을 반환한다.
  function close() { form.close(); setCalendar(false); trigger.current?.focus(); }
  const f = form.applied; const chips: { key: keyof Filters; label: string; value: string; category?: string }[] = [
    ...([['from', 'Start date'], ['to', 'End date'], ['status', 'Status'], ['currency', 'Currency'], ['min', 'Min amount'], ['max', 'Max amount'], ['search', 'Search']] as [keyof Filters, string][]).filter(([key]) => f[key] !== '').map(([key, label]) => ({ key, label, value: String(f[key]) })),
    ...f.categories.map(id => ({ key: 'categories' as const, label: 'Category', value: categories.find(row => row.id === id)?.name ?? id, category: id })),
    ...(f.client ? [{ key: 'client' as const, label: 'Client', value: form.choices.data?.clients.find(row => row.id === f.client)?.name ?? f.client }] : []), ...(f.project ? [{ key: 'project' as const, label: 'Project', value: form.choices.data?.projects.find(row => row.id === f.project)?.name ?? f.project }] : []), ...(f.receipt ? [{ key: 'receipt' as const, label: 'Has receipt', value: f.receipt === 'yes' ? 'Yes' : 'No' }] : []),
  ];
  return <div ref={root} className="ledger-filter-host" onCompositionStart={() => { form.composing.current = true; }} onCompositionEnd={() => { form.composing.current = false; }} onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); if (calendar) { setCalendar(false); first.current?.focus(); } else close(); } if (event.key === "Enter") { if (form.composing.current || event.nativeEvent.isComposing || event.keyCode === 229) event.preventDefault(); else if (event.target instanceof HTMLInputElement) { event.preventDefault(); form.apply(); } } }}>
    <div className="ledger-filter-top"><label className="ledger-expense-search"><Search size={20} /><input aria-label="Find an expense" maxLength={200} placeholder="Find an expense" value={form.draft.search} onChange={e => form.change({ search: e.target.value })} onBlur={() => form.apply()} /></label><button ref={trigger} aria-expanded={form.open} onClick={() => { setCalendar(false); form.toggle(); }}><Filter size={18} /> Filters</button></div>
    {form.open && <div className="ledger-filter-panel" role="region" aria-label="Expense filters"><div className="ledger-filter-grid"><label>Date Range<button ref={first} type="button" aria-expanded={calendar} onClick={() => setCalendar(!calendar)}>{form.draft.from || "Start Date"} → {form.draft.to || "End Date"}</button></label>
      {select("status", "Status", expenseStatuses.map(name => ({ id: name, name })))}
      <label>Category<select aria-label="Expense filter Category" value="" onChange={e => { if (e.target.value && !form.draft.categories.includes(e.target.value)) form.apply({ categories: [...form.draft.categories, e.target.value] }); }}><option value="">Select...</option>{categories.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select><span className="ledger-category-selection">{form.draft.categories.map(id => <button key={id} type="button" onClick={() => form.apply({ categories: form.draft.categories.filter(value => value !== id) })}>{categories.find(row => row.id === id)?.name ?? id} ×</button>)}</span></label>
      {select("client", "Client", form.choices.data?.clients ?? [])}{select("currency", "Currency", ledgerCurrencies.map(name => ({ id: name, name })))}{select("project", "Project", (form.choices.data?.projects ?? []).filter(row => !form.draft.client || row.clientId === form.draft.client))}
      <div className="ledger-filter-amounts">{([['min', 'Min Amount'], ['max', 'Max Amount']] as const).map(([key, label]) => <label key={key}>{label}<input aria-label={`Expense filter ${label}`} inputMode="decimal" placeholder="0.00" value={form.draft[key]} onChange={e => form.change({ [key]: e.target.value })} onBlur={() => form.apply()} /></label>)}</div>{select("receipt", "Has Receipt", [{ id: "yes", name: "Yes" }, { id: "no", name: "No" }])}</div>
      {calendar && <ExpenseRangePicker from={form.draft.from} to={form.draft.to} now={now} onChange={form.change} onApply={form.apply} onPreset={label => form.apply(expenseDateRange(label, now))} onClose={() => { setCalendar(false); first.current?.focus(); }} />}
      {form.error && <p role="alert">{form.error}</p>}<button type="button" className="ledger-filter-close" onClick={close}>Close filters</button>
    </div>}
    {!form.open && form.error && <p role="alert">{form.error}</p>}
    <div className="ledger-filter-chips">{chips.map(chip => <button key={`${chip.key}:${chip.category ?? ""}`} aria-label={`Remove ${chip.label}${chip.category ? ` ${chip.value}` : ""}`} onClick={() => form.remove(chip.key, chip.category)}><small>{chip.label}</small> {chip.value} ×</button>)}{chips.length > 0 && <button onClick={form.clear}>Clear filters</button>}</div>
  </div>;
}
