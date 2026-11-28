import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { Scenario } from "@/features/preview";
import { useContracts } from "../hooks/use-contracts";
import { ContractWizard } from "./contract-wizard";

// 기능 : 계약 소개·선택 진입을 기존 업무 URL과 연결하고 잘못된 프로젝트를 복구한다.
export function ContractWorkspace() {
  const query = useContracts(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const { contractId } = useParams();
  const projectId = params.get("project") ?? ""; const invalid = !!projectId && !!query.data && !query.data.projects.some(row => row.id === projectId);
  // 기능 : 계약 전용 query만 변경하고 외부 query·hash·이력 문맥을 보존한다.
  function update(values: Record<string, string | null>) { const next = new URLSearchParams(params); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state }); }
  return <section className="contract-workspace">
    {query.state.scenario === "denied" ? <p role="alert">Contracts are unavailable in this access scenario.</p> : query.isPending ? <p role="status">Loading contracts…</p> : query.isError ? <div role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry loading contracts</button></div> : contractId ? <div role="alert">Contract unavailable. <Link to="/app/contracts">Return to contracts</Link></div> : invalid ? <div role="alert">This project is unavailable. <button onClick={() => update({ project: null, create: null })}>Reset contract view</button></div> : <>
      <div className="contract-introduction"><div className="contract-intro-art" aria-hidden="true"><div><strong>Sign Contract</strong><p>Type your legal name to complete signature:</p><span>Signature Preview</span><i>Jane Smith</i></div></div><div><h1>Contracts &amp; Simple E-Signing</h1><p>Use standardized contracts or create a completely custom one. Enter your payment terms and scope, and send it to be e-signed.</p><button className="contract-primary" disabled={!query.editable} onClick={() => update({ create: "contract" })}>Create a Contract</button><button className="contract-link" disabled title="The recorded sample destination is unavailable.">See Sample</button></div></div>
      {params.get("create") === "contract" && query.data && (query.editable ? <ContractWizard key={`${location.key}:${query.state.scenario}`} data={query.data} projectId={projectId} onClose={() => update({ create: null })} /> : <p role="alert">Only the workspace owner can create contracts outside the empty preview.</p>)}
    </>}
    <details className="client-tools contract-tools"><summary>Contract preview controls</summary><label>Contract scenario<select aria-label="Contract scenario" value={query.state.scenario} onChange={event => query.store.setScenario(event.target.value as Scenario)}>{["normal", "slow", "read-error", "write-error", "empty", "denied"].map(value => <option key={value}>{value}</option>)}</select></label></details>
  </section>;
}
