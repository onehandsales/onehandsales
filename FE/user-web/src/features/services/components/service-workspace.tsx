import { useSearchParams } from "react-router-dom";
import { ArrowDownUp, ChevronLeft, MoreHorizontal, Search, SlidersHorizontal, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { Scenario } from "@/features/preview";
import { useServiceNavigation } from "../hooks/use-service-navigation";
import { useServices } from "../hooks/use-services";
import { servicePrice } from "../model/service-values";
import type { Service } from "../model/service-types";
import { ServiceEditor, ServiceDelete } from "./service-editor";
import { ServiceActions } from "./service-actions";
import { ServiceTemplates } from "./service-templates";

// 기능 : 서비스 목록·분류·URL 문맥·편집 진입을 단일 저장소와 연결한다.
export function ServiceWorkspace() {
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
  function categoryName(row: Service) { return data?.categories.find(value => value.id === row.categoryId)?.name ?? "Uncategorized"; }
  const rows = (data?.services ?? []).filter(row => (!category || row.categoryId === category) && `${row.name} ${row.description}`.toLowerCase().includes(search.toLowerCase())).sort((a,b) => {
    const result = sort === "price" ? a.currency.localeCompare(b.currency) || a.priceMinor - b.priceMinor : sort === "category" ? categoryName(a).localeCompare(categoryName(b)) : a.name.localeCompare(b.name);
    return (result || a.id.localeCompare(b.id)) * (direction === "desc" ? -1 : 1);
  });
  const hiddenSaved = navigation.saved && !rows.some(row => row.id === navigation.saved?.id);
  // 기능 : 이전 방문의 장애 제어가 현재 요청을 무효화하지 않게 한다.
  function changeScenario(event: React.ChangeEvent<HTMLSelectElement>) { if (query.entry.isCurrent()) query.store.setScenario(event.currentTarget.value as Scenario); }
  return <section className="service-workspace"><h1 tabIndex={-1} data-service-heading>Services</h1><nav className="service-tabs" aria-label="Service sections"><button aria-current={tab === "services" ? "page" : undefined} onClick={() => update({ tab: null })}>Services</button><button aria-current={tab === "categories" ? "page" : undefined} onClick={() => update({ tab: "categories" })}>Categories</button></nav>
    <div className="service-toolbar">{tab === "categories" ? <><button onClick={() => update({ tab: null })}><ChevronLeft size={16} /> All Services</button><button className="service-primary" disabled title="Category management is outside this preview's current scope.">New Category</button></> : <><label className="service-search"><Search size={16} /><input aria-label="Search services" placeholder="Search…" value={navigation.search} onBlur={navigation.finishSearch} onCompositionStart={navigation.composition.start} onCompositionEnd={navigation.endComposition} onKeyDown={navigation.keyDown} onChange={event => navigation.changeSearch(event.target.value)} />{navigation.search && <button aria-label="Clear service search" onClick={navigation.clearSearch}><X size={16} /></button>}</label><button disabled={!navigation.ready()} onClick={navigation.openFilters}><SlidersHorizontal size={15} /> Filters</button><div className="service-toolbar-spacer" /><button disabled={!navigation.ready()} onClick={() => navigation.open({ view: "templates", edit: null, delete: null })}>View Templates</button><button className="service-primary" disabled={!query.editable || !navigation.ready()} onClick={() => navigation.open({ view: "new", edit: null, delete: null })}>New Service</button></>}</div>
    <div ref={query.status} tabIndex={-1} aria-label="Services query status">{query.state.scenario === "denied" ? <p role="alert">Services are unavailable in this access scenario.</p> : (query.isPending || (!!targetId && !query.prepared && !query.isError)) ? <p role="status">Loading services…</p> : query.isError ? <div role="alert">{query.error.message}<button onClick={query.retry}>Retry loading services</button></div> : invalid ? <div role="alert">This service view is unavailable. <button onClick={clear}>Reset service view</button></div> : tab === "categories" ? <div className="service-categories">{data?.categories.length === 0 && <p>No categories yet.</p>}{data?.categories.map(row => <div key={row.id} style={{ borderLeftColor: row.color }}><button onClick={() => navigation.open({ tab: null, category: row.id })}>{row.name}</button><button disabled aria-label={`Manage ${row.name}`} title="Category management is outside this preview's current scope."><MoreHorizontal size={18} /></button></div>)}</div> : <>
      <div className="service-table-scroll"><table className="service-table"><thead><tr>{[["name","Service Name"],["price","Price"],["category","Category"]].map(([key,label]) => <th key={key} aria-sort={sort === key ? direction === "asc" ? "ascending" : "descending" : "none"}><button onClick={() => changeSort(key!)}>{label} <ArrowDownUp size={13} /></button></th>)}<th><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map(row => { const category = data?.categories.find(item => item.id === row.categoryId); return <tr key={row.id} data-service-id={row.id}><td><button className="service-name" onClick={() => navigation.open({ edit: row.id, delete: null, view: null })}>{row.name}</button></td><td>{servicePrice(row)}</td><td><span className="service-category" style={category ? { color: category.color, background: `${category.color}12` } : undefined}>{category?.name ?? "Uncategorized"}</span></td><td><ServiceActions key={query.entry.key} name={row.name} current={navigation.ready} editable={query.editable && navigation.ready()} onEdit={() => navigation.open({ edit: row.id, delete: null, view: null })} onDelete={() => navigation.open({ delete: row.id, edit: null, view: null })} /></td></tr>; })}</tbody></table></div>
      {!rows.length && <div className="service-empty" role="status"><h2>{data?.services.length ? "No matching services" : "No services yet"}</h2>{data?.services.length ? <button onClick={clear}>Clear filters</button> : <p>Add a service or choose a template to build your library.</p>}</div>}
    </>}
    </div>
    {navigation.saved && <p role="status" className="service-saved">Service saved.{hiddenSaved ? " This service is outside the current search/category filters." : ""} <button onClick={navigation.editSaved}>View saved service</button><button onClick={navigation.dismissSaved}>Dismiss saved service</button></p>}
    {!invalid && !query.isError && !query.isPending && query.state.scenario !== "denied" && <>
      {navigation.filters && <Dialog title="Filters" onClose={navigation.cancelFilters}><label className="service-filter-field">Category<select aria-label="Filter category" value={navigation.filters.category} onChange={event => navigation.changeCategory(event.target.value)}><option value="">All categories</option>{data?.categories.map(row => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label><div className="service-dialog-actions"><button onClick={navigation.cancelFilters}>Cancel</button><button className="service-primary" onClick={navigation.applyFilters}>Apply filters</button></div></Dialog>}
      {mode === "templates" && <ServiceTemplates key={query.entry.key} scope={query.scope} editable={query.editable} onClose={() => close()} onEdit={row => update({ view: null, edit: row.id, delete: null })} />}
      {(mode === "new" || (editId && query.prepared)) && (query.editable ? <ServiceEditor key={query.entry.key} scope={query.scope} row={target} categories={data?.categories ?? []} onClose={() => close()} onSaved={close} /> : <Dialog title="Service access" onClose={() => close()}><p>Only the workspace owner can edit services in this preview.</p></Dialog>)}
      {deleteId && query.prepared && target && (query.editable ? <ServiceDelete key={query.entry.key} scope={query.scope} row={target} onClose={() => close()} onDeleted={() => close()} /> : <Dialog title="Service access" onClose={() => close()}><p>Only the workspace owner can delete services in this preview.</p></Dialog>)}
    </>}
    <details className="client-tools"><summary>Service preview controls</summary><label>Service scenario<select aria-label="Service scenario" value={query.state.scenario} onChange={changeScenario}>{["normal","slow","read-error","write-error","empty","denied"].map(value => <option key={value}>{value}</option>)}</select></label></details>
  </section>;
}
