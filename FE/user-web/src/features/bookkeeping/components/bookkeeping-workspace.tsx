import { LedgerExpenseEmpty } from "./ledger-expense-empty";
import { useRef, useState } from "react";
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
  const query = useBookkeeping(); const nav = useBookkeepingNavigation();
  return <section className="ledger-workspace"><h1>Bookkeeping</h1><nav className="ledger-tabs" aria-label="Bookkeeping tabs">{(["overview", "expenses", "income"] as LedgerTab[]).map(tab => <button key={tab} aria-current={nav.tab === tab || (tab === "expenses" && nav.tab === "categories") ? "page" : undefined} onClick={() => nav.update({ tab })}>{tab[0]!.toUpperCase() + tab.slice(1)}</button>)}</nav>
    <div className="ledger-body"><details className="ledger-preview-tools"><summary>Local bookkeeping scenarios</summary><label>Scenario<select aria-label="Bookkeeping scenario" value={query.state.scenario} onChange={event => query.store.setScenario(event.target.value as Scenario)}>{["normal", "slow", "read-error", "write-error", "empty", "denied"].map(value => <option key={value}>{value}</option>)}</select></label><p>Local memory only. No bank connection or payment processing.</p></details>
      {nav.invalid ? <div role="alert">Invalid bookkeeping URL.<button onClick={nav.recover}>Reset bookkeeping URL</button></div> : <BookkeepingContent key={nav.location.key} query={query} nav={nav} />}
    </div></section>;
}
// 기능 : 각 이력 항목의 표시·모달 초안을 소유하여 뒤로가기에 오래된 초안을 남기지 않는다.
function BookkeepingContent({ query, nav }: { query: ReturnType<typeof useBookkeeping>; nav: ReturnType<typeof useBookkeepingNavigation> }) {
  const [categoryOpen, setCategoryOpen] = useState(false); const [menu, setMenu] = useState(false); const [notice, setNotice] = useState(""); const newCategory = useRef<HTMLButtonElement>(null); const expenseMenu = useRef<HTMLButtonElement>(null);
  const totals = query.data ? ledgerView(query.data, nav.period) : null;
  // 기능 : 실제 진입 버튼을 복귀 대상으로 남기고 이전 성공 안내를 폐기한다.
  function openCategory() { newCategory.current?.focus(); setNotice(""); setCategoryOpen(true); }
  return <><LedgerPeriod value={nav.period} onApply={value => nav.update(value)} />
    {nav.tab === "categories" ? <div className="ledger-toolbar"><button onClick={() => nav.update({ tab: "expenses" })}>‹ All Expenses</button><button ref={newCategory} className="ledger-primary" disabled={!query.editable || !query.data || query.isFetching} onClick={openCategory}>New Category</button></div> : nav.tab === "expenses" ? <div className="ledger-toolbar"><span /><div className="ledger-menu" onKeyDown={event => { if (event.key === "Escape") { setMenu(false); expenseMenu.current?.focus(); } }}><button ref={expenseMenu} aria-label="Expense options" aria-expanded={menu} onClick={() => setMenu(!menu)}>•••</button>{menu && <div>{["Edit Multiple", "Import Expenses", "Manage Categories", "Download CSV", "Delete All"].map(label => <button key={label} disabled={label !== "Manage Categories"} onClick={() => nav.update({ tab: "categories" })}>{label}</button>)}</div>}</div></div> : null}
    {notice && <div className="ledger-notice" role="status">{notice}<button aria-label="Dismiss bookkeeping notice" onClick={() => { setNotice(""); newCategory.current?.focus(); }}>×</button></div>}
    {query.isFetching && <p role="status">Loading bookkeeping…</p>}{query.error ? <div role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry bookkeeping</button></div> : query.data && totals ? <>
      {nav.tab === "categories" && <LedgerCategories data={query.data} scope={query.scope} editable={query.editable && !query.isFetching} />}
      {nav.tab === "overview" && <LedgerOverview data={query.data} period={nav.period} onExpenses={() => nav.update({ tab: "expenses" })} onCategories={() => nav.update({ tab: "categories" })} />}
      {nav.tab === "expenses" && (totals.expenses.length ? <LedgerExpenses rows={totals.expenses} categories={query.data.categories} /> : query.data.expenses.length ? <p>No expenses in this period and currency.</p> : <LedgerExpenseEmpty />)}
      {nav.tab === "income" && (totals.incomes.length ? <LedgerIncomes rows={totals.incomes} /> : <p>{query.data.incomes.length ? "No income in this period and currency." : "No income yet."}</p>)}
    </> : null}
    {categoryOpen && <CategoryEditor scope={query.scope} onClose={() => setCategoryOpen(false)} onSaved={row => { setCategoryOpen(false); setNotice(`${row.name} has been successfully added!`); }} />}
  </>;
}
