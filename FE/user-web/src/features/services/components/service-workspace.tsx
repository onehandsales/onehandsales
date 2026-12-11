import { useRef } from "react";
import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ArrowDownUp,ChevronLeft,MoreHorizontal,Search,SlidersHorizontal,X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useServiceNavigation } from "../hooks/use-service-navigation";
import { useServices } from "../hooks/use-services";
import type { Service } from "../model/service-types";
import { servicePrice } from "../model/service-values";
import { ServiceActions } from "./service-actions";
import { ServiceDelete,ServiceEditor } from "./service-editor";
import { ServiceTemplates } from "./service-templates";

// 기능 : 서비스 목록·분류·URL 문맥·편집 진입을 단일 저장소와 연결한다.
export function ServiceWorkspace() {
  const { t, locale } = useLocale();
  const searchField = useRef<HTMLInputElement>(null);
  const query = useServices(); const [params] = useSearchParams(); const navigation = useServiceNavigation(query);
  const { update, close } = navigation;
  const data = query.data; const tab = params.get("tab") ?? "services"; const category = params.get("category") ?? ""; const sort = params.get("sort") ?? "name"; const direction = params.get("order") ?? "asc"; const search = params.get("q") ?? "";
  const mode = params.get("view"); const editId = params.get("edit"); const deleteId = params.get("delete"); const targetId = editId || deleteId;
  const target = data?.services.find(row => row.id === targetId) ?? null;
  const invalid = !["services", "categories"].includes(tab) || !["name","price","category"].includes(sort) || !["asc","desc"].includes(direction) || (!!category && !!data && !data.categories.some(row => row.id === category)) || (params.has("view") && !["templates","new"].includes(mode ?? "")) || (params.has("edit") && !editId) || (params.has("delete") && !deleteId) || (!!targetId && !!data && !target) || [!!mode, !!editId, !!deleteId].filter(Boolean).length > 1;
  // 기능 : 잘못된 상태도 실제 URL에서 지우며 연결된 외부 query는 보존한다.
  function clear() { update({ tab: null, category: null, sort: null, order: null, q: null, view: null, edit: null, delete: null }); }
  // 기능 : 표 머리 클릭마다 같은 열의 방향을 전환한다.
  function changeSort(key: string) { update({ sort: key, order: sort === key && direction === "asc" ? "desc" : "asc" }); }
  // 기능 : 비교할 분류 이름을 표시용으로 찾으며 식별은 원래 ID를 유지한다.
  function categoryName(row: Service) { return data?.categories.find(value => value.id === row.categoryId)?.name ?? t({ key: "service.uncategorized" }); }
  const rows = (data?.services ?? []).filter(row => (!category || row.categoryId === category) && `${row.name} ${row.description}`.toLowerCase().includes(search.toLowerCase())).sort((a,b) => {
    const result = sort === "price" ? a.currency.localeCompare(b.currency) || a.priceMinor - b.priceMinor : sort === "category" ? categoryName(a).localeCompare(categoryName(b), locale) : a.name.localeCompare(b.name, locale);
    return (result || a.id.localeCompare(b.id)) * (direction === "desc" ? -1 : 1);
  });
  const hiddenSaved = navigation.saved && !rows.some(row => row.id === navigation.saved?.id);
  // 기능 : 삭제되는 검색 지우기 버튼의 초점을 같은 검색 입력으로 옮긴다.
  function clearSearch() { if (query.entry.isCurrent()) { navigation.clearSearch(); searchField.current?.focus(); } }
  // 기능 : 이전 방문의 장애 제어가 현재 요청을 무효화하지 않게 한다.
  return <section className="service-workspace">
    <header className="service-heading">
      <h1 tabIndex={-1} data-service-heading>{t({ key: "service.title" })}</h1>
      {tab !== "categories" && <div className="service-heading-actions">
        <Button variant="secondary" disabled={!navigation.ready()} onClick={() => navigation.open({ view: "templates", edit: null, delete: null })}>
          {t({ key: "service.templates" })}
        </Button>
        <Button disabled={!query.editable || !navigation.ready()} onClick={() => navigation.open({ view: "new", edit: null, delete: null })}>
          {t({ key: "service.new" })}
        </Button>
      </div>}
    </header>
    <nav className="service-tabs" aria-label={t({ key: "service.sections" })}>
      <button type="button" aria-current={tab === "services" ? "page" : undefined} onClick={() => update({ tab: null })}>{t({ key: "service.title" })}</button>
      <button type="button" aria-current={tab === "categories" ? "page" : undefined} onClick={() => update({ tab: "categories" })}>{t({ key: "service.categories" })}</button>
    </nav>
    <div className="service-toolbar">
      {tab === "categories" ? <>
        <Button variant="secondary" onClick={() => update({ tab: null })}><ChevronLeft size={16} aria-hidden="true" />{t({ key: "service.all" })}</Button>
        <Button disabled title={t({ key: "service.categoryUnavailable" })}>{t({ key: "service.newCategory" })}</Button>
      </> : <>
        <label className="service-search"><Search size={17} aria-hidden="true" />
          <input ref={searchField} aria-label={t({ key: "service.search" })} placeholder={t({ key: "service.searchHint" })} value={navigation.search}
            onBlur={navigation.finishSearch} onCompositionStart={navigation.composition.start} onCompositionEnd={navigation.endComposition}
            onKeyDown={navigation.keyDown} onChange={event => navigation.changeSearch(event.target.value)} />
          {navigation.search && <button type="button" aria-label={t({ key: "service.clearSearch" })} onClick={clearSearch}><X size={16} aria-hidden="true" /></button>}
        </label>
        <Button variant="secondary" disabled={!navigation.ready()} aria-expanded={!!navigation.filters} onClick={navigation.openFilters}>
          <SlidersHorizontal size={16} aria-hidden="true" />{t({ key: "service.filters" })}
        </Button>
      </>}
    </div>
    <div ref={query.status} tabIndex={-1} aria-label={t({ key: "service.status" })}>
      {query.state.scenario === "denied" ? <p role="alert">{t({ key: "service.denied" })}</p> :
        query.isPending || (!!targetId && !query.prepared && !query.isError) ? <p role="status">{t({ key: "service.loading" })}</p> :
        query.isError ? <div role="alert"><p>{t({ key: "service.readError" })}</p>
          <Button variant="secondary" onClick={query.retry}>{t({ key: "service.retry" })}</Button></div> :
        invalid ? <div role="alert">{t({ key: "service.invalid" })} <Button variant="secondary" onClick={clear}>{t({ key: "service.restore" })}</Button></div> :
        tab === "categories" ? <div className="service-categories">
          {data?.categories.length === 0 && <p>{t({ key: "service.noCategories" })}</p>}
          {data?.categories.map(row => <div key={row.id} style={{ borderLeftColor: row.color }}>
            <button type="button" onClick={() => navigation.open({ tab: null, category: row.id })}>{row.name}</button>
            <button type="button" disabled aria-label={t({ key: "service.manage", values: { name: row.name } })}
              title={t({ key: "service.categoryUnavailable" })}><MoreHorizontal size={18} aria-hidden="true" /></button>
          </div>)}
        </div> : rows.length ? <div className="service-table-scroll" tabIndex={0} role="region" aria-label={t({ key: "service.title" })}>
          <table className="service-table"><thead><tr>
            {([["name", "service.name"], ["price", "service.price"], ["category", "service.category"]] as const).map(([key, label]) =>
              <th key={key} scope="col" aria-sort={sort === key ? direction === "asc" ? "ascending" : "descending" : undefined}>
                <button type="button" onClick={() => changeSort(key)}>{t({ key: label })} <ArrowDownUp size={13} aria-hidden="true" /></button>
              </th>)}
            <th scope="col"><span className="sr-only">{t({ key: "service.actions" })}</span></th>
          </tr></thead><tbody>
            {rows.map(row => <tr key={row.id} data-service-id={row.id}>
              <td><button type="button" className="service-name" onClick={() => navigation.open({ edit: row.id, delete: null, view: null })}>{row.name}</button></td>
              <td>{servicePrice(row, locale)}</td>
              <td><span className="service-category">{categoryName(row)}</span></td>
              <td><ServiceActions key={query.entry.key} name={row.name} current={navigation.ready} editable={query.editable && navigation.ready()}
                onEdit={() => navigation.open({ edit: row.id, delete: null, view: null })}
                onDelete={() => navigation.open({ delete: row.id, edit: null, view: null })} /></td>
            </tr>)}
          </tbody></table>
        </div> : <div className="service-empty" role="status">
          <h2>{t({ key: data?.services.length ? "service.noMatch" : "service.empty" })}</h2>
          {data?.services.length ? <Button variant="secondary" onClick={event => { clear(); if (event.currentTarget === document.activeElement) searchField.current?.focus(); }}>
            {t({ key: "service.clearFilters" })}</Button> : <p>{t({ key: "service.emptyHint" })}</p>}
        </div>}
    </div>
    {navigation.saved && <p role="status" className="service-saved">
      {t({ key: "service.saved" })}{hiddenSaved && <> {t({ key: "service.hiddenSaved" })}</>}
      <Button variant="quiet" onClick={navigation.editSaved}>{t({ key: "service.viewSaved" })}</Button>
      <Button variant="quiet" onClick={navigation.dismissSaved}>{t({ key: "service.dismissSaved" })}</Button>
    </p>}
    {!invalid && !query.isError && !query.isPending && query.state.scenario !== "denied" && <>
      {navigation.filters && <Dialog title={t({ key: "service.filters" })} onClose={navigation.cancelFilters}>
        <label className="service-filter-field">{t({ key: "service.category" })}
          <select aria-label={t({ key: "service.filterCategory" })} value={navigation.filters.category}
            onChange={event => navigation.changeCategory(event.target.value)}>
            <option value="">{t({ key: "service.allCategories" })}</option>
            {data?.categories.map(row => <option value={row.id} key={row.id}>{row.name}</option>)}
          </select>
        </label>
        <div className="service-dialog-actions">
          <Button variant="secondary" onClick={navigation.cancelFilters}>{t({ key: "common.cancel" })}</Button>
          <Button onClick={navigation.applyFilters}>{t({ key: "service.apply" })}</Button>
        </div>
      </Dialog>}
      {mode === "templates" && <ServiceTemplates key={query.entry.key} scope={query.scope} editable={query.editable} onClose={() => close()}
        onEdit={row => update({ view: null, edit: row.id, delete: null })} />}
      {(mode === "new" || (editId && query.prepared)) && (query.editable ?
        <ServiceEditor key={query.entry.key} scope={query.scope} row={target} categories={data?.categories ?? []} onClose={() => close()} onSaved={close} /> :
        <Dialog title={t({ key: "service.access" })} onClose={() => close()}><p>{t({ key: "service.editAccess" })}</p></Dialog>)}
      {deleteId && query.prepared && target && (query.editable ?
        <ServiceDelete key={query.entry.key} scope={query.scope} row={target} onClose={() => close()} onDeleted={() => close()} /> :
        <Dialog title={t({ key: "service.access" })} onClose={() => close()}><p>{t({ key: "service.deleteAccess" })}</p></Dialog>)}
    </>}
  </section>;
}
