import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search, List, LayoutGrid, ListFilter, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { PreviewError } from "@/features/preview";
import { useTimeEntry } from "../hooks/use-time-entry";
import { useTimeReadRetry } from "../hooks/use-time-read-retry";
import { useTimeEntries } from "../hooks/use-time-entries";
import { filterTime, timeFilterIssue, timeFilters, type TimeFilters as Filters } from "../model/time-report";
import { TimeFilters } from "./time-filters";
import { TimeEntries } from "./time-entries";
import { TimeInsights } from "./time-insights";
import { TimeEntryLink } from "./time-entry-link";
// 기능 : 목록·인사이트 조회와 URL 필터·작업 상세 왕복을 같은 기록 집합에 연결한다.
export function TimeWorkspace() {
  const { t } = useLocale();
  const searchField = useRef<HTMLInputElement>(null);
  const query = useTimeEntries(); const entry = useTimeEntry(); const retry = useTimeReadRetry([query]);
  const location = useLocation(); const navigate = useNavigate(); const [params] = useSearchParams();
  const insights = params.get("tab") === "insights"; const filters = timeFilters(params);
  const [search, setSearch] = useState(filters.search); const composition = useRef({ active: false, ticket: 0 });
  const heading = useRef<HTMLHeadingElement>(null); const focus = useRef<{ key: string; owner: Element | null } | null>(null);
  const dialog = useRef<{ key: string; kind: "filters" | "time.list" | "time.grouped" | "time.options" } | null>(null); const [opened, setOpened] = useState<typeof dialog.current>(null);
  const currentDialog = opened?.key === entry.key && dialog.current === opened ? opened : null;
  const filtersOpen = currentDialog?.kind === "filters"; const notice = currentDialog && currentDialog.kind !== "filters" ? currentDialog.kind : "";
  const denied = query.state.scenario === "denied" || query.error instanceof PreviewError && query.error.kind === "denied";
  const filterError = timeFilterIssue(filters) || (params.has("tab") && !["entries", "insights"].includes(params.get("tab")!) ? "time.badTab" : "");
  const rows = !filterError && query.data ? filterTime(query.data.entries, filters) : [];
  // 기능 : 방문·범위 변경은 검색 조합과 열린 창·예약 초점을 폐기하고 확정 검색만 복원한다.
  useEffect(function visit() { setSearch(filters.search); composition.current.active = false; composition.current.ticket++; dialog.current = null; setOpened(null); focus.current = null; }, [entry.key, filters.search]);
  // 기능 : 성공한 재조회는 현재 방문의 초점 소유권이 남아 있을 때만 제목으로 연결한다.
  useEffect(function retryFocus() { const saved = focus.current; if (saved && !query.isFetching) { focus.current = null; if (!query.error && entry.isCurrent() && saved.key === entry.key && (document.activeElement === document.body || document.activeElement === saved.owner)) heading.current?.focus(); } }, [query.isFetching, query.error, entry]);
  // 기능 : 현재 방문의 시간 조건만 변경하여 다른 query·hash·state를 보존한다.
  function update(changes: Record<string, string>, replace = false) { if (!entry.isCurrent()) return; const next = new URLSearchParams(params); for (const [key, value] of Object.entries(changes)) next.set(key, value); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state, preventScrollReset: true }); }
  // 기능 : 검색 초안은 즉시 표시하고 조합 밖의 입력만 기존 즉시 검색으로 확정한다.
  function changeSearch(value: string) { if (!entry.isCurrent()) return; setSearch(value); if (!composition.current.active) update({ q: value }, true); }
  // 기능 : 새 조합은 이전 종료 예약보다 우선한다.
  function startSearch() { if (!entry.isCurrent()) return; composition.current.active = true; composition.current.ticket++; }
  // 기능 : 연속 조합이 없는 종료만 같은 이벤트 구간 뒤에 검색으로 확정한다.
  function endSearch(value: string) { if (!entry.isCurrent() || !composition.current.active) return; composition.current.active = false; const ticket = ++composition.current.ticket; queueMicrotask(function commit() { if (entry.isCurrent() && ticket === composition.current.ticket && !composition.current.active) update({ q: value }, true); }); }
  // 기능 : 종료되지 않은 조합의 초점 이탈은 확정 검색으로 되돌린다.
  function blurSearch() { if (!entry.isCurrent() || !composition.current.active) return; composition.current.active = false; composition.current.ticket++; setSearch(filters.search); }
  // 기능 : 한 번 열린 필터·안내를 고유 객체로 구분하여 빠른 중복 열기를 막는다.
  function openDialog(kind: "filters" | "time.list" | "time.grouped" | "time.options") { if (!entry.isCurrent() || dialog.current) return; const value = { key: entry.key, kind }; dialog.current = value; setOpened(value); }
  // 기능 : 현재 창의 닫기만 동기 확정하여 이전 Cancel이 재열린 창을 닫지 못하게 한다.
  function closeDialog() { if (!entry.isCurrent() || !currentDialog || dialog.current !== currentDialog) return; dialog.current = null; setOpened(null); }
  // 기능 : 현재 열기의 필터 초안만 URL로 적용한다.
  function apply(next: Filters) { if (!entry.isCurrent() || !currentDialog || dialog.current !== currentDialog) return; closeDialog(); update({ timeProjectFilter: next.project, timeTaskFilter: next.task, timeMemberFilter: next.member, billing: next.billing, from: next.from, to: next.to }); }
  // 기능 : 시간 필터만 초기화하고 유효한 탭과 다른 기능의 문맥을 보존한다.
  function clear() { if (!entry.isCurrent()) return; const next = new URLSearchParams(params); for (const key of ["q", "timeProjectFilter", "timeTaskFilter", "timeMemberFilter", "billing", "from", "to"]) next.delete(key); if (next.has("tab") && !["entries", "insights"].includes(next.get("tab")!)) next.delete("tab"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, preventScrollReset: true }); searchField.current?.focus(); }
  // 기능 : 실제 실패한 조회만 재시도하고 현재 초점 소유자를 기록한다.
  function retryRead() { if (retry()) focus.current = { key: entry.key, owner: document.activeElement }; }
  // 기능 : 두 탭을 주소 복사와 이력이 가능한 링크로 제공한다.
  function tabTarget(tab: string) { const next = new URLSearchParams(params); next.set("tab", tab); return { pathname: location.pathname, search: next.toString(), hash: location.hash }; }
  return <div className="time-workspace">
    <header>
      <div className="time-page-heading">
        <h1 ref={heading} tabIndex={-1}>{t({ key: "time.title" })}</h1>
        {!insights && <div className="time-toolbar-right"><TimeEntryLink className="button button--primary client-primary">{t({ key: "time.addHours" })}</TimeEntryLink></div>}
      </div>
      <nav aria-label={t({ key: "time.views" })}>
        <Link to={tabTarget("entries")} state={location.state} onClick={event => { if (!entry.isCurrent()) event.preventDefault(); }}
          aria-current={!insights ? "page" : undefined}>{t({ key: "time.entries" })}</Link>
        <Link to={tabTarget("insights")} state={location.state} onClick={event => { if (!entry.isCurrent()) event.preventDefault(); }}
          aria-current={insights ? "page" : undefined}>{t({ key: "time.insights" })}</Link>
      </nav>
    </header>
    <div className="time-workspace-body">
      <div className="time-list-toolbar">
        <label className="time-search"><Search size={18} aria-hidden="true" />
          <input ref={searchField} aria-label={t({ key: "time.search" })} placeholder={t({ key: "time.search" })} value={search}
            onChange={event => changeSearch(event.target.value)} onCompositionStart={startSearch}
            onCompositionEnd={event => endSearch(event.currentTarget.value)} onBlur={blurSearch}
            onKeyDown={event => { if ((composition.current.active || event.nativeEvent.isComposing || event.keyCode === 229) && event.key === "Enter") event.preventDefault(); }} />
        </label>
        <Button variant="secondary" disabled={denied || query.isError || query.isPending} aria-expanded={filtersOpen} onClick={() => openDialog("filters")}>
          <ListFilter size={17} aria-hidden="true" />{t({ key: "time.filters" })}
        </Button>
        <Button variant="quiet" onClick={() => openDialog(insights ? "time.grouped" : "time.list")}>
          {insights ? <LayoutGrid size={17} aria-hidden="true" /> : <List size={17} aria-hidden="true" />}
          {t({ key: insights ? "time.grouped" : "time.list" })}
        </Button>
        {!insights && <Button variant="quiet" aria-label={t({ key: "time.options" })} onClick={() => openDialog("time.options")}>
          <MoreHorizontal size={20} aria-hidden="true" />
        </Button>}
      </div>
      {denied ? <div role="alert" className="time-empty"><h2>{t({ key: "time.deniedTitle" })}</h2><p>{t({ key: "time.denied" })}</p></div> :
        query.isError ? <div role="alert" className="time-empty"><h2>{t({ key: "time.readError" })}</h2>
          <p>{t({ key: "common.errorMessage" })}</p><Button variant="secondary" onClick={retryRead}>{t({ key: "time.retryRead" })}</Button></div> :
        query.isPending ? <p role="status">{t({ key: "common.loading" })}</p> : <>
          {query.isFetching && <p role="status">{t({ key: "time.refresh" })}</p>}
          {filterError ? <div className="time-empty" role="alert"><p>{t({ key: filterError })}</p>
            <Button variant="secondary" onClick={clear}>{t({ key: "time.clear" })}</Button></div> :
            !query.data?.entries.length ? <div className="time-empty"><h2>{t({ key: "time.empty" })}</h2>
              <p>{t({ key: "time.emptyHint" })}</p><TimeEntryLink className="button button--primary client-primary">{t({ key: "time.addHours" })}</TimeEntryLink></div> :
              !rows.length ? <div className="time-empty"><h2>{t({ key: "time.missing" })}</h2>
                <p>{t({ key: "time.missingHint" })}</p><Button variant="secondary" onClick={clear}>{t({ key: "time.clear" })}</Button></div> :
                insights ? <TimeInsights rows={rows} filters={filters} /> : <TimeEntries key={entry.key} rows={rows} />}
          {query.data?.historicalSummary && <p className="time-summary-note">{t({ key: "time.historical" })}</p>}
        </>}
    </div>
    {filtersOpen && !denied && !query.isError && <TimeFilters initial={filters} rows={query.data?.entries ?? []}
      onApply={apply} onClose={closeDialog} isCurrent={() => entry.isCurrent() && !!currentDialog && dialog.current === currentDialog} />}
    {notice && <Dialog title={t({ key: notice })} onClose={closeDialog}>
      <p>{t({ key: notice === "time.list" ? "time.listHint" : notice === "time.grouped" ? "time.groupedHint" : "time.optionsHint" })}</p>
    </Dialog>}
  </div>;
}
