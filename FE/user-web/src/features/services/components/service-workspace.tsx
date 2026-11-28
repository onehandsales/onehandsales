import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowDownUp, ChevronLeft, MoreHorizontal, Search, SlidersHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { Scenario } from "@/features/preview";
import { useServices } from "../hooks/use-services";
import { servicePrice } from "../model/service-values";
import type { Service } from "../model/service-types";
import { ServiceEditor, ServiceDelete } from "./service-editor";
import { ServiceActions } from "./service-actions";
import { ServiceTemplates } from "./service-templates";

// 기능 : 서비스 목록·분류·URL 문맥·편집 진입을 단일 저장소와 연결한다.
export function ServiceWorkspace() {
  const query = useServices(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate();
  const [filtersAt, setFiltersAt] = useState<string | null>(null); const [categoryDraft, setCategoryDraft] = useState("");
  // 기능 : 뒤로·앞으로 돌아와도 이전 이력에서 열었던 필터 초안을 되살리지 않는다.
  useEffect(function discardFilterDraft() { setFiltersAt(null); }, [location.key]);
  const data = query.data; const tab = params.get("tab") ?? "services"; const category = params.get("category") ?? ""; const sort = params.get("sort") ?? "name"; const direction = params.get("order") ?? "asc"; const search = params.get("q") ?? "";
  const mode = params.get("view"); const editId = params.get("edit"); const deleteId = params.get("delete"); const targetId = editId || deleteId;
  const target = data?.services.find(row => row.id === targetId) ?? null;
  const invalid = !["services", "categories"].includes(tab) || !["name","price","category"].includes(sort) || !["asc","desc"].includes(direction) || (!!category && !!data && !data.categories.some(row => row.id === category)) || (!!mode && !["templates","new"].includes(mode)) || (!!targetId && !!data && !target) || [!!mode, !!editId, !!deleteId].filter(Boolean).length > 1;
  // 기능 : 다른 query·hash를 유지하면서 서비스 전용 URL 상태만 갱신한다.
  function update(values: Record<string, string | null>, replace = false) { const next = new URLSearchParams(params); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state }); }
  // 기능 : 모달 닫기는 초안 전용 URL을 제거하고 조회 조건으로 돌아간다.
  function close() { update({ view: null, edit: null, delete: null }); }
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
  return <section className="service-workspace"><h1>Services</h1><nav className="service-tabs" aria-label="Service sections"><button aria-current={tab === "services" ? "page" : undefined} onClick={() => update({ tab: null })}>Services</button><button aria-current={tab === "categories" ? "page" : undefined} onClick={() => update({ tab: "categories" })}>Categories</button></nav>
    <div className="service-toolbar">{tab === "categories" ? <><button onClick={() => update({ tab: null })}><ChevronLeft size={16} /> All Services</button><button className="service-primary" disabled title="Category management is outside this preview's current scope.">New Category</button></> : <><label className="service-search"><Search size={16} /><input aria-label="Search services" placeholder="Search…" value={search} onChange={event => update({ q: event.target.value }, true)} /></label><button onClick={() => { setCategoryDraft(category); setFiltersAt(location.key); }}><SlidersHorizontal size={15} /> Filters</button><div className="service-toolbar-spacer" /><button onClick={() => update({ view: "templates", edit: null, delete: null })}>View Templates</button><button className="service-primary" disabled={!query.editable || query.isError || query.isPending} onClick={() => update({ view: "new", edit: null, delete: null })}>New Service</button></>}</div>
    {query.state.scenario === "denied" ? <p role="alert">Services are unavailable in this access scenario.</p> : query.isPending ? <p role="status">Loading services…</p> : query.isError ? <div role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry loading services</button></div> : invalid ? <div role="alert">This service view is unavailable. <button onClick={clear}>Reset service view</button></div> : tab === "categories" ? <div className="service-categories">{data?.categories.length === 0 && <p>No categories yet.</p>}{data?.categories.map(row => <div key={row.id} style={{ borderLeftColor: row.color }}><button onClick={() => update({ tab: null, category: row.id })}>{row.name}</button><button disabled aria-label={`Manage ${row.name}`} title="Category management is outside this preview's current scope."><MoreHorizontal size={18} /></button></div>)}</div> : <>
      <div className="service-table-scroll"><table className="service-table"><thead><tr>{[["name","Service Name"],["price","Price"],["category","Category"]].map(([key,label]) => <th key={key} aria-sort={sort === key ? direction === "asc" ? "ascending" : "descending" : "none"}><button onClick={() => changeSort(key!)}>{label} <ArrowDownUp size={13} /></button></th>)}<th><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map(row => { const category = data?.categories.find(item => item.id === row.categoryId); return <tr key={row.id} data-service-id={row.id}><td><button className="service-name" onClick={() => update({ edit: row.id, delete: null, view: null })}>{row.name}</button></td><td>{servicePrice(row)}</td><td><span className="service-category" style={category ? { color: category.color, background: `${category.color}12` } : undefined}>{category?.name ?? "Uncategorized"}</span></td><td><ServiceActions key={location.key} name={row.name} editable={query.editable} onEdit={() => update({ edit: row.id, delete: null, view: null })} onDelete={() => update({ delete: row.id, edit: null, view: null })} /></td></tr>; })}</tbody></table></div>
      {!rows.length && <div className="service-empty" role="status"><h2>{data?.services.length ? "No matching services" : "No services yet"}</h2>{data?.services.length ? <button onClick={clear}>Clear filters</button> : <p>Add a service or choose a template to build your library.</p>}</div>}
    </>}
    {!invalid && !query.isError && !query.isPending && query.state.scenario !== "denied" && <>
      {filtersAt === location.key && <Dialog title="Filters" onClose={() => setFiltersAt(null)}><label className="service-filter-field">Category<select aria-label="Filter category" value={categoryDraft} onChange={event => setCategoryDraft(event.target.value)}><option value="">All categories</option>{data?.categories.map(row => <option value={row.id} key={row.id}>{row.name}</option>)}</select></label><div className="service-dialog-actions"><button onClick={() => setFiltersAt(null)}>Cancel</button><button className="service-primary" onClick={() => { setFiltersAt(null); update({ category: categoryDraft }); }}>Apply filters</button></div></Dialog>}
      {mode === "templates" && <ServiceTemplates key={`${location.key}:${query.state.scenario}`} scope={query.scope} editable={query.editable} onClose={close} onEdit={row => update({ view: null, edit: row.id, delete: null })} />}
      {(mode === "new" || editId) && (query.editable ? <ServiceEditor key={`${location.key}:${query.state.scenario}`} scope={query.scope} row={target} categories={data?.categories ?? []} onClose={close} onSaved={() => { close(); }} /> : <Dialog title="Service access" onClose={close}><p>Only the workspace owner can edit services in this preview.</p></Dialog>)}
      {deleteId && target && (query.editable ? <ServiceDelete key={`${location.key}:${query.state.scenario}`} scope={query.scope} row={target} onClose={close} onDeleted={close} /> : <Dialog title="Service access" onClose={close}><p>Only the workspace owner can delete services in this preview.</p></Dialog>)}
    </>}
    <details className="client-tools"><summary>Service preview controls</summary><label>Service scenario<select aria-label="Service scenario" value={query.state.scenario} onChange={event => query.store.setScenario(event.currentTarget.value as Scenario)}>{["normal","slow","read-error","write-error","empty","denied"].map(value => <option key={value}>{value}</option>)}</select></label></details>
  </section>;
}
