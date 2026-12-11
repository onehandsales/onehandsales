import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { readProjectDocumentOrigin } from "@/features/projects/data-access";
import { ViewedObject } from "@/features/global-search";
import { ListFilter,Search,Send } from "lucide-react";
import { useEffect,useId,useRef,useState } from "react";
import { Link,useLocation,useNavigate,useParams,useSearchParams } from "react-router-dom";
import { useProposalSearch } from "../hooks/use-proposal-search";
import { useProposals } from "../hooks/use-proposals";
import { proposalAmount,proposalReturnPath } from "../model/proposal-values";
import { ProposalCreate } from "./proposal-create";
import { ProposalEditor } from "./proposal-editor";

// 기능 : 제안서 목록과 생성·상세 진입을 URL 및 같은 문서 저장소에 연결한다.
export function ProposalWorkspace(){
  const { t, locale } = useLocale();
  const searchField = useRef<HTMLInputElement>(null);
  const [filtersAt,setFiltersAt]=useState<string|null>(null);const filterPanelId=useId();const query=useProposals();const {proposalId}=useParams();const [params]=useSearchParams();const location=useLocation();const navigate=useNavigate();const search=params.get("q")??"";const project=params.get("project")??"";
  const focus=useRef<{destination:string;owner:Element|null}|null>(null);
  const filters=filtersAt===location.key;
  // 기능 : 화면 이력 이동은 적용된 URL 조건을 보존하고 이전 필터 패널만 폐기한다.
  useEffect(function closePreviousFilters(){setFiltersAt(null);},[location.key]);
  // 기능 : 제안서 전용 query만 바꾸며 외부 query·hash·이력 문맥은 유지한다.
  function update(values:Record<string,string|null>,replace=false){if(!query.entry.isCurrent())return;const next=new URLSearchParams(params);Object.entries(values).forEach(([key,value])=>{if(value)next.set(key,value);else next.delete(key);});void navigate({pathname:location.pathname,search:next.toString(),hash:location.hash},{replace,state:location.state});}
  // 기능 : 생성 닫기 후 목적지 조회가 끝날 때까지 소유한 초점만 복구한다.
  function closeCreate(){if(!query.entry.isCurrent())return;const origin=readProjectDocumentOrigin(location.state,query.scope,project);if(origin){void navigate({pathname:origin.pathname,search:origin.search,hash:origin.hash},{state:origin.state,replace:true});return;}const owner=document.activeElement;update({create:null});if(owner===document.body||owner?.closest('dialog'))focus.current={owner,destination:query.entry.source.getKey()};}
  useEffect(function restoreCreateFocus(){const target=focus.current;if(!target)return;if(target.destination!==query.entry.source.getKey()){focus.current=null;return;}const active=document.activeElement;if(active!==document.body&&active!==target.owner&&active?.id!=="main-content"&&active?.isConnected){focus.current=null;return;}if(!query.entry.isCurrent())return;if(!query.isCurrent()||(!query.prepared&&!query.isError)){query.status.current?.focus();target.owner=query.status.current;return;}focus.current=null;(query.status.current?.querySelector<HTMLElement>('button:not(:disabled)')??query.status.current)?.focus();});
  const input=useProposalSearch(search,query,value=>update({q:value},true));
  const detailData=query.data??query.preparedData;const row=detailData?.proposals.find(row=>row.id===proposalId);const retainedDetail=!!proposalId&&query.prepared&&!!row;const invalid=!!project&&!!query.data&&!query.data.projects.some(row=>row.id===project);const rows=(query.data?.proposals??[]).filter(row=>row.archivedAt===null&&(!project||row.projectId===project)&&row.title.toLowerCase().includes(search.toLowerCase()));
  const statusKeys = { Drafted: "proposal.drafted", Sent: "proposal.sentStatus", Accepted: "proposal.acceptedStatus" } as const;
  const headings = ["proposal.listColumn", "proposal.client", "proposal.project", "proposal.amount", "proposal.status"] as const;
  return <section ref={query.status} tabIndex={-1} className={`proposal-workspace${proposalId ? " has-editor" : ""}`}>
    {retainedDetail && query.isError && <div role="alert">{t({ key: "proposal.readError" })}<Button variant="secondary" onClick={() => void query.retry()}>{t({ key: "proposal.retry" })}</Button></div>}
    {query.state.scenario === "denied" ? <p role="alert">{t({ key: "proposal.denied" })}</p> :
      (query.isPending && !retainedDetail) || (!query.prepared && !query.isError) ? <p role="status">{t({ key: "proposal.loading" })}</p> :
      query.isError && !retainedDetail ? <div role="alert">{t({ key: "proposal.readError" })}<Button variant="secondary" onClick={() => void query.retry()}>{t({ key: "proposal.retry" })}</Button></div> :
      proposalId ? row ? <>
        {!query.isFetching && <ViewedObject kind="Proposal" id={row.id} />}
        <ProposalEditor key={`${query.entry.key}:${row.id}`} proposal={row}
          projectName={detailData?.projects.find(project => project.id === row.projectId)?.name ?? t({ key: "proposal.projectUnavailable" })} />
      </> : <div role="alert"><h1>{t({ key: "proposal.unavailable" })}</h1>
        <Link to="/app/proposals" state={location.state} onClick={event => { if (!query.entry.isCurrent()) event.preventDefault(); }}>{t({ key: "proposal.return" })}</Link></div> :
      invalid ? <div role="alert">{t({ key: "proposal.projectUnavailable" })} <Button variant="secondary" onClick={() => update({ project: null, create: null })}>{t({ key: "proposal.reset" })}</Button></div> : <>
        <header className="proposal-list-heading">
          <h1>{t({ key: "proposal.title" })}</h1>
          {!!query.data?.proposals.length && <Button className="proposal-primary proposal-new-list" disabled={!query.editable} onClick={() => update({ create: "proposal" })}>
            {t({ key: "proposal.new" })}
          </Button>}
        </header>
        {!query.data?.proposals.length && !search && !project ? <div className="proposal-introduction">
          <p>{t({ key: "proposal.intro" })}</p>
          <Button className="proposal-primary" disabled={!query.editable} onClick={() => update({ create: "proposal" })}>{t({ key: "proposal.createTitle" })}</Button>
        </div> : <>
          <nav className="proposal-list-tabs" aria-label={t({ key: "proposal.views" })}>
            <span aria-current="page">{t({ key: "proposal.title" })}</span>
            <button type="button" disabled title={t({ key: "proposal.templatesUnavailable" })}>{t({ key: "proposal.templatesMine" })}</button>
          </nav>
          <div className="proposal-list-filters">
            <label className="proposal-search"><Search size={18} aria-hidden="true" />
              <input ref={searchField} aria-label={t({ key: "proposal.search" })} placeholder={t({ key: "proposal.search" })}
                value={input.draft} onChange={event => input.change(event.target.value)} onCompositionStart={input.start}
                onCompositionEnd={input.end} onBlur={input.blur} onKeyDown={input.keyDown} />
            </label>
            <Button variant="secondary" className="proposal-filter-trigger" aria-expanded={filters} aria-controls={filters ? filterPanelId : undefined}
              onClick={() => { if (query.isCurrent()) setFiltersAt(filters ? null : location.key); }}>
              <ListFilter size={17} aria-hidden="true" />{t({ key: "proposal.filters" })}
            </Button>
          </div>
          {filters && <div id={filterPanelId} className="proposal-list-filters">
            <select aria-label={t({ key: "proposal.projectFilter" })} value={project} onChange={event => { if (event.target.value !== project) update({ project: event.target.value }); }}>
              <option value="">{t({ key: "proposal.allProjects" })}</option>
              {query.data?.projects.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
          </div>}
          {!!rows.length && <div className="proposal-list-scroll" tabIndex={0} role="region" aria-label={t({ key: "proposal.title" })}>
            <table className="proposal-list"><thead><tr>{headings.map(key => <th scope="col" key={key}>{t({ key })}</th>)}</tr></thead><tbody>
              {rows.map(row => <tr key={row.id} data-proposal-id={row.id}>
                <td><Link to={`/app/proposals/${encodeURIComponent(row.id)}`} onClick={event => { if (!query.isCurrent()) event.preventDefault(); }}
                  state={{ ...location.state, proposalReturnTo: location.pathname + location.search + location.hash }}>{row.title}</Link></td>
                <td>{row.recipient.name}</td>
                <td><Link to={`/app/projects/${encodeURIComponent(row.projectId)}`} state={location.state}
                  onClick={event => { if (!query.isCurrent()) event.preventDefault(); }}>
                  {query.data?.projects.find(project => project.id === row.projectId)?.name ?? t({ key: "proposal.projectUnavailable" })}
                </Link></td>
                <td>{proposalAmount(row, locale)}</td><td>{t({ key: statusKeys[row.status] })}</td>
              </tr>)}
            </tbody></table>
          </div>}
          {!rows.length && <p role="status" className="proposal-empty-list">{t({ key: search || project ? "proposal.noResults" : "proposal.empty" })}{" "}
            {(search || project) && <Button variant="secondary" onClick={() => { update({ q: null, project: null }); searchField.current?.focus(); }}>{t({ key: "proposal.clear" })}</Button>}
          </p>}
        </>}
      </>}
    {!proposalId && !invalid && params.get("create") === "proposal" && query.prepared && query.preparedData && (query.editable ?
      <ProposalCreate key={query.entry.key} data={query.preparedData} scope={query.scope} projectId={project} onClose={closeCreate}
        onCreated={row => {
          if (!query.entry.isCurrent()) return;
          const back = new URLSearchParams(params);
          back.delete("create");
          void navigate(`/app/proposals/${encodeURIComponent(row.id)}`, { state: { ...location.state,
            proposalReturnTo: proposalReturnPath((location.state as { proposalReturnTo?: unknown } | null)?.proposalReturnTo,
              "/app/proposals" + (back.size ? `?${back}` : "") + location.hash) } });
        }} /> : <p role="alert">{t({ key: "proposal.ownerOnly" })}</p>)}
  </section>;
}
// 기능 : 프로젝트 Documents & Links에서 동일 제안서 ID를 조회하고 생성 시 관계를 미리 선택한다.
export function ProjectProposals({projectId}:{projectId:string}){const { t } = useLocale();const query=useProposals();const location=useLocation();const rows=query.data?.proposals.filter(row=>row.projectId===projectId)??[];return <section className="project-proposals"><div className="client-panel-title"><h2>{t({ key: "proposal.documents" })}</h2>{query.editable&&<Link className="client-round" aria-label={t({ key: "proposal.newProjectDoc" })} aria-disabled={!query.isCurrent()||query.isError} onClick={event=>{if(!query.isCurrent()||query.isError||!query.editable)event.preventDefault();}} state={{...location.state,proposalReturnTo:location.pathname+location.search+location.hash}} to={`/app/proposals?project=${encodeURIComponent(projectId)}&create=proposal`}><Send size={18}/></Link>}</div>{query.state.scenario==="denied"?<p role="alert">{t({ key: "proposal.denied" })}</p>:(query.isPending||(!query.prepared&&!query.isError))?<p role="status">{t({ key: "proposal.loadingDocs" })}</p>:query.isError?<p role="alert">{query.error.message}<button onClick={()=>void query.retry()}>{t({ key: "proposal.retryDocs" })}</button></p>:rows.length?<ul>{rows.map(row=><li key={row.id} data-proposal-id={row.id}><Link to={`/app/proposals/${encodeURIComponent(row.id)}`} onClick={event=>{if(!query.isCurrent())event.preventDefault();}} state={{...location.state,proposalReturnTo:location.pathname+location.search+location.hash}}>{row.title}</Link> <span>{row.status}{row.archivedAt!==null?" · Archived":""}</span></li>)}</ul>:<div className="project-empty">{t({ key: "proposal.noDocs" })}</div>}</section>;}
