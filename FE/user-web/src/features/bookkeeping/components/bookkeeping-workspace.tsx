import { ExpenseFilters } from "./expense-filters";
import { useExpenseFilters } from "../hooks/use-expense-filters";
import { LedgerExpenseEmpty } from "./ledger-expense-empty";
import { BulkExpenseEditor } from "./bulk-expense-editor";
import { useExpenseSelection } from "../hooks/use-expense-selection";
import { ExpenseEditor } from "./expense-editor";
import { ExpenseDetail } from "./expense-detail";
import { useEffect, useRef, useState } from "react";
import { useBookkeeping } from "../hooks/use-bookkeeping";
import { useBookkeepingNavigation, type LedgerTab } from "../hooks/use-bookkeeping-navigation";
import { ledgerView } from "../model/bookkeeping-values";
import { CategoryEditor } from "./category-editor";
import { LedgerCategories } from "./ledger-categories";
import { LedgerExpenses, LedgerIncomes } from "./ledger-lists";
import { LedgerOverview } from "./ledger-overview";
import { LedgerPeriod } from "./ledger-period";
import type { Scenario } from "@/features/preview";
// 기능 : 장부 탭·조회 상태·분류 진입을 조립하고 도메인 저장은 hook/adapter에 위임한다.
export function BookkeepingWorkspace() {
  const query = useBookkeeping(); const nav = useBookkeepingNavigation(); const filters = useExpenseFilters(query, nav);
  const expenseId = new URLSearchParams(nav.location.search).get("expense"); const previousExpense = useRef(expenseId);
  // 기능 : URL 상세에서 돌아오면 살아 있는 비용 행 또는 신규 진입점으로 초점을 복원한다.
  useEffect(function restoreExpenseFocus() { const previous = previousExpense.current; previousExpense.current = expenseId; if (!previous || expenseId) return; const id = requestAnimationFrame(() => { const target = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-expense-open]")).find(button => button.dataset.expenseOpen === previous); (target ?? document.querySelector<HTMLButtonElement>("[data-new-expense]"))?.focus(); }); return () => cancelAnimationFrame(id); }, [expenseId]);
  return <section className="ledger-workspace"><h1>Bookkeeping</h1><nav className="ledger-tabs" aria-label="Bookkeeping tabs">{(["overview", "expenses", "income"] as LedgerTab[]).map(tab => <button key={tab} aria-current={nav.tab === tab || (tab === "expenses" && nav.tab === "categories") ? "page" : undefined} onClick={() => nav.update({ tab })}>{tab[0]!.toUpperCase() + tab.slice(1)}</button>)}</nav>
    <div className="ledger-body"><details className="ledger-preview-tools"><summary>Local bookkeeping scenarios</summary><label>Scenario<select aria-label="Bookkeeping scenario" value={query.state.scenario} onChange={event => query.store.setScenario(event.target.value as Scenario)}>{["normal", "slow", "read-error", "write-error", "empty", "denied"].map(value => <option key={value}>{value}</option>)}</select></label><p>Local memory only. No bank connection or payment processing.</p></details>
      {nav.tab === "expenses" && !nav.invalid && <ExpenseFilters form={filters} categories={query.data?.categories ?? []} now={query.store.currentTime()} />}
      {nav.invalid ? <div role="alert">Invalid bookkeeping URL.<button onClick={nav.recover}>Reset bookkeeping URL</button></div> : <BookkeepingContent key={nav.location.key} query={query} nav={nav} filters={filters} />}
    </div></section>;
}
// 기능 : 각 이력 항목의 표시·모달 초안을 소유하여 뒤로가기에 오래된 초안을 남기지 않는다.
function BookkeepingContent({ query, nav, filters }: { filters: ReturnType<typeof useExpenseFilters>; query: ReturnType<typeof useBookkeeping>; nav: ReturnType<typeof useBookkeepingNavigation> }) {
  const selection = useExpenseSelection(); const [bulkOpen, setBulkOpen] = useState(false); const bulkTrigger = useRef<HTMLButtonElement>(null);
  const [createdExpense, setCreatedExpense] = useState<string | null>(null);
  const [expenseOpen, setExpenseOpen] = useState(false); const newExpense = useRef<HTMLButtonElement>(null); const expenseId = new URLSearchParams(nav.location.search).get("expense");
  const [categoryOpen, setCategoryOpen] = useState(false); const [menu, setMenu] = useState(false); const [notice, setNotice] = useState(""); const newCategory = useRef<HTMLButtonElement>(null); const expenseMenu = useRef<HTMLButtonElement>(null);
  const totals = query.data ? ledgerView(query.data, nav.period) : null;
  // 기능 : 실제 진입 버튼을 복귀 대상으로 남기고 이전 성공 안내를 폐기한다.
  function openCategory() { newCategory.current?.focus(); setNotice(""); setCategoryOpen(true); }
  // 기능 : 새 비용 입력은 직전 안내를 지우고 진입 초점을 보존한다.
  function openExpense() { newExpense.current?.focus(); setNotice(""); setCreatedExpense(null); setExpenseOpen(true); }
  return <>{nav.tab !== "expenses" && <LedgerPeriod value={nav.period} onApply={value => nav.update(value)} />}
    {nav.tab === "categories" ? <div className="ledger-toolbar"><button onClick={() => nav.update({ tab: "expenses" })}>‹ All Expenses</button><button ref={newCategory} className="ledger-primary" disabled={!query.editable || !query.data || query.isFetching} onClick={openCategory}>New Category</button></div> : nav.tab === "expenses" ? <div className="ledger-toolbar"><button ref={newExpense} data-new-expense className="ledger-primary" disabled={!query.editable || !query.data || query.isFetching} onClick={openExpense} hidden={selection.active}>New Expense</button>{selection.active && <button onClick={() => { selection.cancel(); setNotice(""); requestAnimationFrame(() => newExpense.current?.focus()); }}>Cancel editing</button>}<div className="ledger-menu" hidden={selection.active} onKeyDown={event => { if (event.key === "Escape") { setMenu(false); expenseMenu.current?.focus(); } }}><button ref={expenseMenu} aria-label="Expense options" aria-expanded={menu} onClick={() => setMenu(!menu)}>•••</button>{menu && <div>{["Edit Multiple", "Import Expenses", "Manage Categories", "Download CSV", "Delete All"].map(label => <button key={label} disabled={!query.editable || query.isFetching || !["Manage Categories", "Edit Multiple"].includes(label)} onClick={() => { setMenu(false); if (label === "Edit Multiple") { setNotice(""); selection.start(); } else nav.update({ tab: "categories" }); }}>{label}</button>)}</div>}</div></div> : null}
    {notice && <div className="ledger-notice" role="status">{notice}{createdExpense && <button onClick={() => nav.update({ expense: createdExpense })}>View expense</button>}<button aria-label="Dismiss bookkeeping notice" onClick={() => { setNotice(""); (nav.tab === "categories" ? newCategory : newExpense).current?.focus(); }}>×</button></div>}
    {query.isFetching && <p role="status">Loading bookkeeping…</p>}{query.error ? <div role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry bookkeeping</button></div> : query.data && totals ? <>
      {nav.tab === "categories" && <LedgerCategories data={query.data} scope={query.scope} editable={query.editable && !query.isFetching} />}
      {nav.tab === "overview" && <LedgerOverview data={query.data} period={nav.period} onExpenses={() => nav.update({ tab: "expenses" })} onCategories={() => nav.update({ tab: "categories" })} />}
      {nav.tab === "expenses" && (filters.issue ? <div role="alert">{filters.issue}<button onClick={filters.clear}>Reset expense filters</button></div> : filters.choices.error ? <div role="alert">{filters.choices.error.message}<button onClick={() => void filters.choices.refetch()}>Retry filter choices</button></div> : filters.busy ? <p role="status">Loading expenses…</p> : filters.result?.rows.length ? <LedgerExpenses rows={filters.result.rows} sort={filters.applied.sort} direction={filters.applied.direction} onSort={key => filters.apply({ sort: key, direction: filters.applied.sort === key && filters.applied.direction === "asc" ? "desc" : "asc" })} categories={query.data.categories} onOpen={id => nav.update({ expense: id })} selection={{ active: selection.active, ids: selection.targets.map(row => row.id), disabled: !query.editable || query.isFetching || bulkOpen, toggle: row => { setNotice(""); selection.toggle(row); }, all: () => { setNotice(""); selection.all(filters.result?.rows ?? []); } }} /> : query.data.expenses.length ? <p className="ledger-filter-empty">No expenses yet.<small>No expenses match the applied filters.</small></p> : <LedgerExpenseEmpty onCreate={openExpense} disabled={!query.editable || query.isFetching} />)}
      {nav.tab === "income" && (totals.incomes.length ? <LedgerIncomes rows={totals.incomes} /> : <p>{query.data.incomes.length ? "No income in this period and currency." : "No income yet."}</p>)}
    </> : null}
    {nav.tab === "expenses" && filters.result && filters.result.pages > 1 && <nav aria-label="Expense pages"><button disabled={Number(filters.applied.page) <= 1} onClick={() => filters.apply({ page: String(Number(filters.applied.page) - 1) })}>Previous page</button><span>Page {filters.applied.page} of {filters.result.pages}</span><button disabled={Number(filters.applied.page) >= filters.result.pages} onClick={() => filters.apply({ page: String(Number(filters.applied.page) + 1) })}>Next page</button></nav>}
    {nav.tab === "expenses" && selection.active && <div className="ledger-bulk-bar"><span>{selection.targets.length} expenses selected</span><button ref={bulkTrigger} disabled={!selection.targets.length || !query.editable || query.isFetching || !filters.result || filters.busy || selection.targets.some(target => !filters.result!.rows.some(row => row.id === target.id))} onClick={() => { bulkTrigger.current?.focus(); setNotice(""); setBulkOpen(true); }}>Edit Category</button><button className="ledger-delete" disabled title="Expense deletion is outside this preview">{selection.targets.length === 1 ? "Delete Expense" : "Delete Expenses"}</button></div>}
    {bulkOpen && query.data && <BulkExpenseEditor scope={query.scope} targets={selection.targets} rows={query.data.expenses} categories={query.data.categories} onClose={() => setBulkOpen(false)} onSaved={count => { setBulkOpen(false); selection.cancel(); setNotice(`${count} expenses updated category successfully`); requestAnimationFrame(() => newExpense.current?.focus()); }} />}
    {expenseOpen && query.data && <ExpenseEditor scope={query.scope} categories={query.data.categories} onClose={() => setExpenseOpen(false)} onSaved={row => { setExpenseOpen(false); setCreatedExpense(row.id); setNotice(`You created a new ${row.billable ? "unbilled" : "non-billable"} expense.${row.day < nav.period.from || row.day > nav.period.to || row.currency !== nav.period.currency ? " Outside the current period or currency." : ""}`); }} />}
    {expenseId && query.data && !query.error && !query.isFetching && <ExpenseDetail row={query.data.expenses.find(row => row.id === expenseId)} categories={query.data.categories} onClose={() => nav.update({ expense: null }, true)} />}
    {categoryOpen && <CategoryEditor scope={query.scope} onClose={() => setCategoryOpen(false)} onSaved={row => { setCategoryOpen(false); setNotice(`${row.name} has been successfully added!`); }} />}
  </>;
}
