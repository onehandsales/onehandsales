import { useEffect, useRef } from "react";
import { ViewedObject } from "@/features/global-search";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { Scenario } from "@/features/preview";
import { useContracts } from "../hooks/use-contracts";
import { ContractEditor } from "./contract-editor";
import { ContractList } from "./contract-list";
import { ContractWizard } from "./contract-wizard";

// 기능 : 계약 소개·선택 진입을 기존 업무 URL과 연결하고 잘못된 프로젝트를 복구한다.
export function ContractWorkspace() {
  const query = useContracts(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const { contractId } = useParams();
  const data = query.data ?? query.preparedData;
  const projectId = params.get("project") ?? ""; const invalid = !!projectId && !!data && !data.projects.some(row => row.id === projectId);
  const focus = useRef<{ destination: string; owner: Element | null } | null>(null);
  const row=data?.contracts.find(value=>value.id===contractId);
  // 기능 : 계약 전용 query만 변경하고 외부 query·hash·이력 문맥을 보존한다.
  function update(values: Record<string, string | null>, replace = false) { if (!query.entry.isCurrent()) return; const next = new URLSearchParams(params); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, replace }); }
  // 기능 : 생성 취소 후 현재 목적지의 조회가 끝날 때까지 소유한 초점만 복구한다.
  function closeCreate() { if (!query.entry.isCurrent()) return; const owner = document.activeElement; update({ create: null }); if (owner === document.body || owner?.closest(".contract-wizard, .contract-create")) focus.current = { owner, destination: query.entry.source.getKey() }; }
  // 기능 : 새 이력이나 외부 초점은 존중하고 준비·오류·생성 진입점 순서로 복귀한다.
  useEffect(function restoreCreateFocus() { const target = focus.current; if (!target) return; if (target.destination !== query.entry.source.getKey()) { focus.current = null; return; } const active = document.activeElement; if (active !== document.body && active !== target.owner && active?.id !== "main-content" && active?.isConnected) { focus.current = null; return; } if (!query.entry.isCurrent()) return; if (!query.isCurrent() || (!query.prepared && !query.isError)) { query.status.current?.focus(); target.owner = query.status.current; return; } focus.current = null; (query.status.current?.querySelector<HTMLElement>('.contract-primary:not(:disabled), [role="alert"] button:not(:disabled)') ?? query.status.current)?.focus(); });
  return <section ref={query.status} tabIndex={-1} className="contract-workspace">{contractId && row && !query.isFetching && !query.isError && <ViewedObject kind="Contract" id={row.id}/>}
    {query.isError && <div role="alert">{query.error.message}<button onClick={() => void query.retry()}>Retry loading contracts</button></div>}
    {query.state.scenario === "denied" ? <p role="alert">Contracts are unavailable in this access scenario.</p> : (!query.prepared && !query.isError && !!contractId) || query.isPending ? <p role="status">Loading contracts…</p> : query.isError && (!data || !!contractId) ? null : contractId ? !row && query.isFetching ? <p role="status">Loading contract…</p> : row ? <ContractEditor key={`${row.id}:${query.entry.key}`} row={row} projectName={data?.projects.find(project=>project.id===row.basics.projectId)?.name??"Project unavailable"} /> : <div role="alert">Contract unavailable. <Link onClick={event => { if (!query.entry.isCurrent()) event.preventDefault(); }} to={{ pathname: "/app/contracts", search: location.search, hash: location.hash }} state={location.state}>Return to contracts</Link></div> : invalid ? <div role="alert">This project is unavailable. <button onClick={() => update({ project: null, create: null })}>Reset contract view</button></div> : <>
      {data && (data.contracts.length > 0 || !!params.get("q") || !!projectId) ? <ContractList data={data} projectId={projectId} search={params.get("q")??""} onSearch={value=>update({q:value},true)} onProject={value=>update({project:value})} onCreate={()=>update({create:"contract"})} editable={query.editable && !query.isFetching && !query.isError} current={() => query.isCurrent() && !query.isError}/> : <div className="contract-introduction"><div className="contract-intro-art" aria-hidden="true"><div><strong>Sign Contract</strong><p>Type your legal name to complete signature:</p><span>Signature Preview</span><i>Jane Smith</i></div></div><div><h1>Contracts &amp; Simple E-Signing</h1><p>Use standardized contracts or create a completely custom one. Enter your payment terms and scope, and send it to be e-signed.</p><button className="contract-primary" disabled={!query.editable || query.isFetching || query.isError} onClick={() => { if (query.isCurrent() && !query.isError) update({ create: "contract" }); }}>Create a Contract</button><button className="contract-link" disabled title="The recorded sample destination is unavailable.">See Sample</button></div></div>}
      {params.get("create") === "contract" && data && (query.editable ? !query.prepared ? <p role="status">Loading contract setup…</p> : <ContractWizard key={query.entry.key} data={data} projectId={projectId} onClose={closeCreate} /> : <p role="alert">Only the workspace owner can create contracts outside the empty preview.</p>)}
    </>}
    <details className="client-tools contract-tools"><summary>Contract preview controls</summary><label>Contract scenario<select aria-label="Contract scenario" value={query.state.scenario} onChange={event => query.store.setScenario(event.target.value as Scenario)}>{["normal", "slow", "read-error", "write-error", "empty", "denied"].map(value => <option key={value}>{value}</option>)}</select></label></details>
  </section>;
}
