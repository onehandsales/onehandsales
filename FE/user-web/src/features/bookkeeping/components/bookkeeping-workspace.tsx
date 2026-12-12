import { Menu } from "@/components/ui/menu";
import type { Message } from "@/lib/i18n/translate";
import { ledgerError } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { CircleCheck } from "lucide-react";
import { useEffect,useRef,useState,type KeyboardEvent,type MouseEvent } from "react";
import { Link,useNavigate } from "react-router-dom";
import { useBookkeeping } from "../hooks/use-bookkeeping";
import { useBookkeepingNavigation } from "../hooks/use-bookkeeping-navigation";
import { useExpenseExport } from "../hooks/use-expense-export";
import { useExpenseFilters } from "../hooks/use-expense-filters";
import { useExpenseSelection } from "../hooks/use-expense-selection";
import { canEditExpense } from "../model/expense-values";
import type { LedgerExpense } from "../model/bookkeeping-types";
import { emptyExpenseFilters,expenseFilterPatch } from "../model/expense-filters";
import { BankConnectionWorkspace } from "./bank-connection-workspace";
import { BulkExpenseEditor } from "./bulk-expense-editor";
import { CategoryEditor } from "./category-editor";
import { ExpenseDetail } from "./expense-detail";
import { ExpenseEditor } from "./expense-editor";
import { ExpenseExportDialog } from "./expense-export-dialog";
import { ExpenseFilters } from "./expense-filters";
import { IncomeWorkspace } from "./income-workspace";
import { LedgerCategories } from "./ledger-categories";
import { LedgerExpenseEmpty } from "./ledger-expense-empty";
import { LedgerExpenses } from "./ledger-lists";
import { LedgerOverview } from "./ledger-overview";
import { LedgerPeriod } from "./ledger-period";
import { OverviewPeriod } from "./overview-period";
// 기능 : 장부·은행·CSV 설정 복귀 경로를 조립하고 이력 초점과 도메인 경계를 보존한다.
export function BookkeepingWorkspace() {
  const { t } = useLocale();
  const navigate = useNavigate(); const query = useBookkeeping(); const nav = useBookkeepingNavigation(); const filters = useExpenseFilters(query, nav);
  const expenseId = new URLSearchParams(nav.location.search).get("expense"); const previousExpense = useRef(expenseId);
  // 기능 : 상세 종료 때 소유한 초점만 복원하고 외부 초점·이전 방문의 예약은 보존한다.
  useEffect(function restoreExpenseFocus() { const previous = previousExpense.current; previousExpense.current = expenseId; if (!previous || expenseId) return; const owner = document.activeElement; if (owner !== document.body && !owner?.closest(".ledger-expense-detail, .ledger-table, [data-new-expense]")) return; const id = requestAnimationFrame(() => { if (!query.entry.isCurrent() || (document.activeElement !== document.body && document.activeElement !== owner)) return; const target = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-expense-open]")).find(button => button.dataset.expenseOpen === previous); (target ?? document.querySelector<HTMLButtonElement>("[data-new-expense]"))?.focus(); }); return () => cancelAnimationFrame(id); }, [expenseId, query.entry]);
  const incomeId = new URLSearchParams(nav.location.search).get("income"); const previousIncome = useRef(incomeId);
  // 기능 : 수입 상세 종료 때 소유한 초점만 현재 방문의 실제 행으로 복원한다.
  useEffect(function restoreIncomeFocus() { const previous = previousIncome.current; previousIncome.current = incomeId; if (!previous || incomeId) return; const owner = document.activeElement; if (owner !== document.body && !owner?.closest(".ledger-income-detail, .ledger-table, [data-new-income]")) return; const frame = requestAnimationFrame(() => { if (!query.entry.isCurrent() || (document.activeElement !== document.body && document.activeElement !== owner)) return; const target = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-income-open]")).find(button => button.dataset.incomeOpen === previous); (target ?? document.querySelector<HTMLButtonElement>("[data-new-income]"))?.focus(); }); return () => cancelAnimationFrame(frame); }, [incomeId, query.entry]);
  const previousBank = useRef(nav.bank); const bankEntry = useRef<"toolbar" | "empty">("toolbar");
  const bankReturn = useRef<{ key: string; source: "toolbar" | "empty"; owner: Element | null } | null>(null);
  // 기능 : 실제 클릭한 비용 안내 또는 도구모음 링크를 소개 종료 후 복귀 대상으로 고정한다.
  function rememberBankEntry(source: "toolbar" | "empty") { if (!query.entry.isCurrent()) return false; bankEntry.current = source; return true; }
  // 기능 : 은행 복귀 조회를 기다린 뒤 같은 방문·소유 초점만 실제 진입점으로 돌린다.
  useEffect(function restoreBankFocus() {
    const previous = previousBank.current; previousBank.current = nav.bank;
    if (previous && !nav.bank && nav.tab === "expenses") { const owner = document.activeElement; bankReturn.current = owner === document.body || owner?.closest(".ledger-bank-page") ? { key: query.entry.key, source: bankEntry.current, owner } : null; }
    const intent = bankReturn.current; if (!intent) return;
    if (intent.key !== query.entry.key || nav.bank || nav.tab !== "expenses" || !query.entry.isCurrent() || (document.activeElement !== intent.owner && document.activeElement !== document.body)) { bankReturn.current = null; return; }
    if (filters.busy) return;
    const frame = requestAnimationFrame(() => {
      if (bankReturn.current !== intent) return; bankReturn.current = null;
      if (!query.entry.isCurrent() || (document.activeElement !== intent.owner && document.activeElement !== document.body)) return;
      (document.querySelector<HTMLElement>(`[data-bank-entry="${intent.source}"]`) ?? document.querySelector<HTMLElement>('[data-bank-entry="toolbar"]'))?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [nav.bank, nav.tab, query.entry, filters.busy]);
  const importReturn = nav.location.state?.importReturn;
  const canReturnImport = importReturn?.pathname === "/app/settings/integrations" && importReturn.workspaceId === query.scope.workspaceId && importReturn.actorId === query.scope.actorId && typeof importReturn.search === "string" && typeof importReturn.hash === "string";
  // 기능 : 현재 방문의 같은 사용자·작업공간 설정 문맥으로만 복귀하고 파일 초안을 복원하지 않는다.
  function backToImport() { if (query.entry.isCurrent() && canReturnImport) void navigate({ pathname: "/app/settings/integrations", search: importReturn.search, hash: importReturn.hash }, { state: importReturn.state }); }
  const dashboardReturn = nav.location.state?.dashboardReturn;
  // 기능 : 현재 방문의 대시보드 복귀만 허용하고 같은 작업공간의 기간·hash·state를 보존한다.
  function backToDashboard() { if (!query.entry.isCurrent()) return; if (dashboardReturn?.pathname === "/app" && dashboardReturn.workspaceId === query.scope.workspaceId && typeof dashboardReturn.search === "string" && typeof dashboardReturn.hash === "string") void navigate({ pathname: "/app", search: dashboardReturn.search, hash: dashboardReturn.hash }, { state: dashboardReturn.state }); }
  if (nav.bank && !nav.invalid) return <BankConnectionWorkspace key={query.entry.key} scope={query.scope} location={nav.location} />;
  const projectReturn = nav.location.state?.expenseCreateOrigin;
  const canReturnToProject = projectReturn?.workspaceId === query.scope.workspaceId && typeof projectReturn.pathname === "string" && /^\/app\/projects\/[^/]+$/.test(projectReturn.pathname) && typeof projectReturn.search === "string" && typeof projectReturn.hash === "string";
  // 기능 : 프로젝트에서 생성한 비용의 검토가 끝나면 원래 프로젝트 탭과 이력 문맥으로 돌아간다.
  function backToProject() { if (canReturnToProject && query.entry.isCurrent()) void navigate({ pathname: projectReturn.pathname, search: projectReturn.search, hash: projectReturn.hash }, { state: projectReturn.state }); }
  return <section className="ledger-workspace"><header className="ledger-header">{canReturnImport && <button onClick={backToImport}>{t({ key: "ledger.backIntegration" })}</button>}{canReturnToProject && <button onClick={backToProject}>{t({ key: "ledger.backProject" })}</button>}{dashboardReturn?.pathname === "/app" && dashboardReturn.workspaceId === query.scope.workspaceId && <button onClick={backToDashboard}>{t({ key: "ledger.backDashboard" })}</button>}<h1>{t({ key: "ledger.title" })}</h1></header><nav className="ledger-tabs" aria-label={t({ key: "ledger.tabs" })}>{(["overview", "expenses", "income"] as const).map(tab => <button key={tab} aria-current={nav.tab === tab || (tab === "expenses" && nav.tab === "categories") ? "page" : undefined} onClick={() => nav.update({ tab })}>{t({ key: `ledger.${tab}` })}</button>)}</nav>
    <div className="ledger-body">
      {nav.tab === "expenses" && !nav.invalid && <ExpenseFilters form={filters} categories={query.data?.categories ?? []} now={query.store.currentTime()} />}
      {nav.invalid ? <div role="alert">{t({ key: "ledger.badUrl" })}<button onClick={nav.recover}>{t({ key: "ledger.resetUrl" })}</button></div> : <BookkeepingContent key={nav.location.key} query={query} nav={nav} filters={filters} onBankEnter={rememberBankEntry} />}
    </div></section>;
}
// 기능 : 이력별 초안을 소유하고 비용·집계 검증을 분리하며 은행 소개 링크는 거래와 독립적으로 연결한다.
function BookkeepingContent({ query, nav, filters, onBankEnter }: { onBankEnter(source: "toolbar" | "empty"): boolean; filters: ReturnType<typeof useExpenseFilters>; query: ReturnType<typeof useBookkeeping>; nav: ReturnType<typeof useBookkeepingNavigation> }) {
  const { t, locale } = useLocale();
  // 기능 : 실제 현재 방문의 은행 진입 링크만 URL 이동과 복귀 대상 기록을 허용한다.
  function enterBank(event: MouseEvent<HTMLAnchorElement>) { if (!onBankEnter("toolbar")) event.preventDefault(); }
  const navigate = useNavigate();
  const actions = { "Edit Multiple": "ledger.multiEdit", "Import Expenses": "ledger.importExpenses", "Manage Categories": "ledger.categories", "Download CSV": "ledger.downloadCsv", "Delete All": "ledger.deleteAll" } as const;
  const exportForm = useExpenseExport(query.scope);
  const [incomeOpen, setIncomeOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false); const bulkOpenRef = useRef(false); const bulkTrigger = useRef<HTMLButtonElement>(null); const bulkFocusOwner = useRef<Element | null>(null);
  const selection = useExpenseSelection(canSelect);
  const [createdExpense, setCreatedExpense] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<LedgerExpense | null>(null);
  const [focusExpenseEdit, setFocusExpenseEdit] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false); const newExpense = useRef<HTMLButtonElement>(null); const expenseId = new URLSearchParams(nav.location.search).get("expense");
  const menuLife = useRef({ open: false, cycle: 0 }); const menuCycle = menuLife.current.cycle;
  const [categoryOpen, setCategoryOpen] = useState(false); const [menu, setMenu] = useState(false); const [feedback, setFeedback] = useState<{ messages: Message[]; id: number; kind: "" | "bulk" }>({ messages: [], id: 0, kind: "" }); const notice = feedback.messages.map(t).join(" "); const noticeSequence = useRef(0); const noticePanel = useRef<HTMLDivElement>(null); const newCategory = useRef<HTMLButtonElement>(null); const expenseMenu = useRef<HTMLButtonElement>(null);
  // 기능 : 같은 문구의 연속 성공도 서로 다른 안내 수명으로 구분한다.
  function setNotice(messages: Message[] = [], kind: "" | "bulk" = "") { setFeedback({ messages, id: ++noticeSequence.current, kind }); }
  // 기능 : 현재 안내만 닫고 안내 밖으로 옮긴 초점은 유지한다.
  function dismissNotice() { if (!query.entry.isCurrent() || feedback.id !== noticeSequence.current) return; const owned = document.activeElement === document.body || noticePanel.current?.contains(document.activeElement); setNotice(); if (owned) (nav.tab === "categories" ? newCategory : newExpense).current?.focus(); }
  // 기능 : 조회/권한/현재 버전과 동기 모달 잠금을 통과한 표시 목록만 선택한다.
  function canSelect() { return query.entry.isCurrent() && query.store.getSnapshot().version === query.state.version && query.editable && !!query.data && !query.error && !query.isFetching && !!filters.result && !filters.busy && !bulkOpenRef.current; }
  // 기능 : 일괄 편집 종료가 소유하는 초점만 복구 대상으로 기록한다.
  function restoreBulkFocus() {
    const owner = document.activeElement;
    if (owner === document.body || owner?.closest(".ledger-bulk-dialog, .ledger-bulk-bar, [data-bulk-cancel]")) {
      bulkFocusOwner.current = owner;
    }
  }
  // 기능 : 저장 뒤 새로 읽는 목록이 준비되면 남아 있는 소유 초점을 비용 추가로 돌려준다.
  useEffect(function focusAfterBulk() {
    const owner = bulkFocusOwner.current;
    if (!owner) return;
    if (selection.active || !query.entry.isCurrent()) {
      bulkFocusOwner.current = null;
      return;
    }
    const target = newExpense.current;
    if (!target || target.disabled || target.hidden) return;
    // 이유 : 닫힌 모달의 공통 복귀 처리가 먼저 끝난 뒤 초점을 확인한다.
    const frame = requestAnimationFrame(() => {
      if (bulkFocusOwner.current !== owner) return;
      if (!target.isConnected || target.disabled) return;
      bulkFocusOwner.current = null;
      if (query.entry.isCurrent() && (document.activeElement === document.body || document.activeElement === owner)) target.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [selection.active, query.entry, query.editable, query.data, query.isFetching]);
  // 기능 : 현재 선택만 종료하며 이전 Cancel은 새 선택·안내·초점에 영향을 주지 않는다.
  function cancelSelection() { if (!selection.cancel()) return; setNotice(); restoreBulkFocus(); }
  // 기능 : 체크 선택은 허용된 수명에서만 안내를 폐기한다.
  function toggleExpense(row: LedgerExpense) { if (selection.toggle(row)) setNotice(); }
  // 기능 : 현재 표시 페이지의 선택만 바꾸고 오래된 전체 선택을 거부한다.
  function selectVisible() { if (selection.all(filters.result?.rows ?? [])) setNotice(); }
  // 기능 : 현재 유효한 선택을 동기 잠근 뒤 일괄 편집을 연다.
  function openBulk() { if (!selection.isCurrent() || !canSelect() || !selection.targets.length || selection.targets.some(target => !filters.result!.rows.some(row => row.id === target.id))) return; bulkOpenRef.current = true; bulkTrigger.current?.focus(); setNotice(); setBulkOpen(true); }
  // 기능 : 하위 폼 종료는 선택을 보존하고 모달 잠금만 해제한다.
  function closeBulk() { bulkOpenRef.current = false; setBulkOpen(false); }
  // 기능 : 정상 저장의 현재 선택만 종료하고 성공 안내와 소유 초점을 복구한다.
  function onBulkSaved(count: number) { if (!query.entry.isCurrent() || !selection.cancel()) return; closeBulk(); setCreatedExpense(null); setNotice([{ key: "ledger.categoriesChanged", values: { count } }], "bulk"); restoreBulkFocus(); }
  // 기능 : 현재 조회·권한·방문에서만 Overview 수입 입력을 연다.
  function openIncome() { if (!query.entry.isCurrent() || query.store.getSnapshot().version !== query.state.version || !query.editable || !query.data || query.error || query.isFetching) return; setIncomeOpen(true); }
  // 기능 : 실제 진입 버튼을 복귀 대상으로 남기고 이전 성공 안내를 폐기한다.
  function openCategory() { if (!query.entry.isCurrent() || !query.editable || !query.data || query.error || query.isFetching) return; newCategory.current?.focus(); setNotice(); setCategoryOpen(true); }
  // 기능 : 새 비용 입력은 직전 안내를 지우고 진입 초점을 보존한다.
  function openExpense() { if (!query.entry.isCurrent() || !query.editable || !query.data || query.error || query.isFetching) return; newExpense.current?.focus(); setNotice(); setCreatedExpense(null); setExpenseOpen(true); }
  // 기능 : 현재 조회의 같은 비용만 편집하고 상세 주소와 선택 문맥을 보존한다.
  function openExpenseEdit(row: LedgerExpense) {
    if (!query.entry.isCurrent() || !query.editable || query.isFetching || query.error
      || query.store.getSnapshot().version !== query.state.version || row.id !== expenseId || !canEditExpense(row)) return;
    setNotice();
    setFocusExpenseEdit(false);
    setEditingExpense(row);
  }

  // 기능 : 같은 상세에서 편집을 취소하면 수정 버튼으로 초점을 돌려준다.
  function cancelExpenseEdit() {
    if (!query.entry.isCurrent()) return;
    setFocusExpenseEdit(true);
    setEditingExpense(null);
  }

  // 기능 : 수정 결과의 같은 ID를 목록·합계와 상세에서 다시 읽는다.
  function finishExpenseEdit() {
    if (!query.entry.isCurrent()) return;
    setEditingExpense(null);
    setNotice([{ key: "ledger.expenseUpdated" }]);
  }
  // 기능 : 저장된 비용 ID를 유지하며 실제 목록에 적용된 기간·통화로만 범위 밖 안내를 판단한다.
  function onExpenseSaved(row: LedgerExpense) {
    if (!query.entry.isCurrent()) return;
    const period = nav.tab === "expenses" ? filters.applied : nav.period;
    const outside = (period.from && row.day < period.from) || (period.to && row.day > period.to) || (period.currency && row.currency !== period.currency);
    setExpenseOpen(false); setCreatedExpense(row.id);
    const messages: Message[] = [{ key: row.billable ? "ledger.createdBillable" : "ledger.createdNonbillable" }];
    if (outside) messages.push({ key: "ledger.outsidePeriod" });
    if (row.personal && !query.data?.includePersonal) messages.push({ key: "ledger.personalHidden" });
    setNotice(messages);
  }
  // 기능 : 현재 메뉴 진입만 열고 닫으며 이전 항목 수명을 동기 폐기한다.
  function toggleExpenseMenu() { if (!query.entry.isCurrent() || menuCycle !== menuLife.current.cycle) return; menuLife.current = { open: !menuLife.current.open, cycle: menuCycle + 1 }; setMenu(menuLife.current.open); }
  // 기능 : 실제로 열린 현재 메뉴만 닫고 지연된 닫기 의도는 폐기한다.
  function closeExpenseMenu() {
    if (!query.entry.isCurrent() || !menuLife.current.open || menuCycle !== menuLife.current.cycle) return;
    menuLife.current = { open: false, cycle: menuCycle + 1 };
    setMenu(false);
  }
  // 기능 : 현재 조회와 쓰기 권한에 맞는 항목만 활성화한다.
  function expenseActionDisabled(action: keyof typeof actions) {
    if (!query.data || query.error || query.isFetching) return true;
    if (action === "Edit Multiple") return !query.editable || !filters.result || filters.busy;
    if (action === "Download CSV") return !filters.result || filters.busy;
    return action === "Delete All";
  }
  // 기능 : 검색이나 메뉴에서 조합 중인 Enter가 업무 명령을 실행하지 않게 한다.
  function guardExpenseActionKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229 || filters.composing.current)) event.preventDefault();
  }
  // 기능 : 열린 현재 메뉴의 허용된 항목만 선택·이동·내보내기를 시작한다.
  function chooseExpenseAction(label: keyof typeof actions) {
    if (!query.entry.isCurrent() || !menuLife.current.open || menuCycle !== menuLife.current.cycle || query.store.getSnapshot().version !== query.state.version || expenseActionDisabled(label)) return;
    if (label === "Download CSV") { openExport(); return; }
    if (label === "Import Expenses") {
      closeExpenseMenu();
      void navigate({ pathname: "/app/settings/integrations", search: nav.location.search, hash: "#expense-import" }, {
        state: { ...nav.location.state, ledgerImportOrigin: { workspaceId: query.scope.workspaceId, actorId: query.scope.actorId, hash: nav.location.hash } },
      });
      return;
    }
    if (label === "Edit Multiple") { if (!selection.start()) return; setNotice(); } else if (label === "Manage Categories") nav.update({ tab: "categories" }); else return;
    closeExpenseMenu();
  }
  // 기능 : 확정 필터만 내보내기로 전달하고 닫기 초점을 살아 있는 메뉴 진입점에 남긴다.
  function openExport() { if (filters.composing.current || !filters.result || filters.busy) return; expenseMenu.current?.focus(); setNotice(); closeExpenseMenu(); exportForm.open(filters.applied); }
  // 기능 : 현재 Overview 조회의 허용된 내보내기만 수락하여 이전 진입점의 초점 이동도 막는다.
  function openOverviewExport() { if (!query.entry.isCurrent() || query.store.getSnapshot().version !== query.state.version || !query.data || query.isFetching || query.error) return false; return exportForm.open({ ...emptyExpenseFilters, ...nav.period }); }
  // 기능 : 수락된 Overview 조회 재시도에서 제거될 버튼의 초점만 유지되는 기간 제어로 이어준다.
  function retryBookkeeping(event: MouseEvent<HTMLButtonElement>) { const owner = document.activeElement; if (!query.retry() || nav.tab !== "overview" || (owner !== event.currentTarget && owner !== document.body) || (document.activeElement !== owner && document.activeElement !== document.body)) return; event.currentTarget.closest(".ledger-body")?.querySelector<HTMLButtonElement>('[data-overview-period="range"]')?.focus(); }
  // 기능 : 정상 재조회 뒤에는 새 집계를 허용하되 이전 방문·버전의 제어는 차단한다.
  function overviewCurrent() { return query.entry.isCurrent() && query.store.getSnapshot().version === query.state.version && !!query.data && !query.error && !query.isFetching; }
  return <>{nav.tab === "overview" ? <OverviewPeriod value={nav.period} onApply={nav.applyPeriod} /> : nav.tab !== "expenses" && <LedgerPeriod value={nav.period} onApply={value => nav.update(value)} />}
    {nav.tab === "categories" ? <div className="ledger-toolbar">
      <button onClick={() => nav.update({ tab: "expenses" })}>‹ {t({ key: "ledger.allExpenses" })}</button>
      <button ref={newCategory} className="ledger-primary" disabled={!query.editable || !query.data || query.isFetching} onClick={openCategory}>{t({ key: "ledger.newCategory" })}</button>
    </div> : nav.tab === "expenses" ? <div className="ledger-toolbar">
      <button ref={newExpense} data-new-expense className="ledger-primary" disabled={!query.editable || !query.data || query.isFetching} onClick={openExpense} hidden={selection.active}>{t({ key: "ledger.newExpense" })}</button>
      {!selection.active && <Link data-bank-entry="toolbar" onClick={enterBank} to={nav.bankTarget} state={nav.location.state}>{t({ key: "ledger.connectBank" })}</Link>}
      {selection.active && <button data-bulk-cancel onClick={cancelSelection}>{t({ key: "ledger.cancelEditing" })}</button>}
      <div className="ledger-menu" hidden={selection.active}>
        <button type="button" ref={expenseMenu} aria-label={t({ key: "ledger.expenseOptions" })} aria-haspopup="menu" aria-expanded={menu} onClick={toggleExpenseMenu}>•••</button>
        {menu && <Menu className="ledger-expense-actions" anchorRef={expenseMenu} label={t({ key: "ledger.expenseOptions" })} onClose={closeExpenseMenu}>
          {(Object.keys(actions) as (keyof typeof actions)[]).map(label =>
            <button type="button" role="menuitem" key={label} disabled={expenseActionDisabled(label)} onKeyDown={guardExpenseActionKey} onClick={() => chooseExpenseAction(label)}>
              {t({ key: actions[label] })}
            </button>
          )}
        </Menu>}
      </div>
    </div> : null}
    {notice && <div ref={noticePanel} className={`ledger-notice${nav.tab === "categories" || feedback.kind === "bulk" ? " ledger-category-notice" : createdExpense ? " ledger-expense-notice" : ""}`} role="status">{(nav.tab === "categories" || feedback.kind === "bulk" || createdExpense) && <CircleCheck aria-hidden="true" size={16} />}<span>{notice}</span>{createdExpense && <button onClick={() => { if (feedback.id === noticeSequence.current) nav.update({ tab: "expenses", expense: createdExpense }); }}>{t({ key: "ledger.viewExpense" })}</button>}<button aria-label={t({ key: "ledger.noticeDismiss" })} onClick={dismissNotice}>×</button></div>}
    {query.isFetching && <p role="status">{t({ key: "ledger.loading" })}</p>}{query.error ? <div role="alert">{ledgerError(locale, query.error.message)}<button onClick={retryBookkeeping}>{t({ key: "ledger.retry" })}</button></div> : query.data ? <>
      {nav.tab === "categories" && <LedgerCategories data={query.data} scope={query.scope} editable={query.editable && !query.isFetching} />}
      {nav.tab === "overview" && <LedgerOverview isCurrent={overviewCurrent} data={query.data} period={nav.period} onExpenses={() => nav.update({ ...expenseFilterPatch({ ...emptyExpenseFilters, ...nav.period }), tab: "expenses" })} onCategories={() => nav.update({ tab: "categories" })} onIncome={() => nav.update({ ...nav.period, tab: "income" })} onAddIncome={openIncome} onAddExpense={openExpense} onExport={openOverviewExport} pending={query.isFetching} editable={query.editable && !query.isFetching} />}
      {nav.tab === "expenses" && (filters.issue ? <div role="alert">{ledgerError(locale, filters.issue)}<button onClick={filters.clear}>{t({ key: "ledger.resetFilters" })}</button></div> : filters.choices.error ? <div role="alert">{ledgerError(locale, filters.choices.error.message)}<button onClick={() => void filters.retryChoices()}>{t({ key: "ledger.retryChoices" })}</button></div> : filters.busy ? <p role="status">{t({ key: "ledger.loadingExpenses" })}</p> : filters.result?.rows.length ? <LedgerExpenses rows={filters.result.rows} sort={filters.applied.sort} direction={filters.applied.direction} onSort={key => filters.changeResults({ sort: key, direction: filters.applied.sort === key && filters.applied.direction === "asc" ? "desc" : "asc" })} categories={query.data.categories} onOpen={id => nav.update({ expense: id })} selection={{ active: selection.active, ids: selection.targets.map(row => row.id), disabled: !query.editable || query.isFetching || bulkOpen, toggle: toggleExpense, all: selectVisible }} /> : query.data.expenses.length ? <p className="ledger-filter-empty">{t({ key: "ledger.expensesEmpty" })}<small>{t({ key: "ledger.filterEmpty" })}</small></p> : <LedgerExpenseEmpty onBankEnter={() => onBankEnter("empty")} bankTarget={nav.bankTarget} returnState={nav.location.state} onCreate={openExpense} disabled={!query.editable || query.isFetching} />)}
    </> : null}
    {nav.tab === "expenses" && filters.result && filters.result.pages > 1 && <nav data-ledger-pagination aria-label={t({ key: "ledger.expensePages" })} tabIndex={-1}><button data-ledger-result-control="previous" disabled={Number(filters.applied.page) <= 1} onClick={() => filters.changeResults({ page: String(Number(filters.applied.page) - 1) })}>{t({ key: "ledger.prevPage" })}</button><span>{t({ key: "ledger.pageCount", values: { page: filters.applied.page, total: filters.result.pages } })}</span><button data-ledger-result-control="next" disabled={Number(filters.applied.page) >= filters.result.pages} onClick={() => filters.changeResults({ page: String(Number(filters.applied.page) + 1) })}>{t({ key: "ledger.nextPage" })}</button></nav>}
    {nav.tab === "expenses" && selection.active && <div className="ledger-bulk-bar"><span>{t({ key: "ledger.selectedExpenses", values: { count: selection.targets.length } })}</span><button ref={bulkTrigger} disabled={!selection.targets.length || !query.editable || query.isFetching || !filters.result || filters.busy || selection.targets.some(target => !filters.result!.rows.some(row => row.id === target.id))} onClick={openBulk}>{t({ key: "ledger.editCategory" })}</button><button className="ledger-delete" disabled title={t({ key: "ledger.deleteExpenseSoon" })}>{selection.targets.length === 1 ? t({ key: "ledger.deleteExpense" }) : t({ key: "ledger.deleteExpenses" })}</button></div>}
    {(nav.tab === "income" || nav.tab === "overview") && <IncomeWorkspace data={query.data} scope={query.scope} pending={query.isFetching} error={!!query.error} editable={query.editable} tab={nav.tab} period={nav.period} incomeId={new URLSearchParams(nav.location.search).get("income")} onNavigate={nav.update} open={incomeOpen} onOpen={openIncome} onClose={() => setIncomeOpen(false)} />}
    {bulkOpen && query.data && <BulkExpenseEditor scope={query.scope} targets={selection.targets} rows={query.data.expenses} categories={query.data.categories} onClose={closeBulk} onSaved={onBulkSaved} />}
    {expenseOpen && query.data && <ExpenseEditor scope={query.scope} categories={query.data.categories} onClose={() => setExpenseOpen(false)} onSaved={onExpenseSaved} />}
    {editingExpense && query.data && <ExpenseEditor existing={editingExpense} scope={query.scope} categories={query.data.categories} onClose={cancelExpenseEdit} onSaved={finishExpenseEdit} />}
    {!editingExpense && expenseId && query.data && !query.error && !query.isFetching && <ExpenseDetail focusEdit={focusExpenseEdit} onEdit={query.editable ? openExpenseEdit : undefined} projectLoading={filters.choices.isFetching} projectName={filters.choices.data?.projects.find(project => project.id === query.data?.expenses.find(row => row.id === expenseId)?.projectId)?.name} row={query.data.expenses.find(row => row.id === expenseId)} categories={query.data.categories} onClose={() => nav.update({ expense: null }, true)} />}
    {exportForm.phase !== "closed" && <ExpenseExportDialog form={exportForm} />}
    {categoryOpen && <CategoryEditor scope={query.scope} onClose={() => setCategoryOpen(false)} onSaved={row => { setCategoryOpen(false); setNotice([{ key: "ledger.categoryAdded", values: { name: row.name } }]); }} />}
  </>;
}
