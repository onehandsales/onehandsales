import { useContracts } from "@/features/contracts";
import { useProposals } from "@/features/proposals";
import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

// 기능 : 같은 프로젝트의 제안서·계약을 원본의 Documents & Links 카드 하나에 모아 표시한다.
export function ProjectDocuments({ projectId }: { projectId: string }) {
  const proposals = useProposals(); const contracts = useContracts(); const location = useLocation();
  const proposalRows = proposals.data?.proposals.filter(row => row.projectId === projectId) ?? [];
  const contractRows = contracts.data?.contracts.filter(row => row.basics.projectId === projectId) ?? [];
  const state = { ...location.state, proposalReturnTo: location.pathname + location.search + location.hash };
  const ready = !proposals.isFetching && !contracts.isFetching && !proposals.isError && !contracts.isError;
  return <section className="project-documents"><div className="client-panel-title"><h2>Documents &amp; Links</h2>{proposals.editable && <Link className="client-round" aria-label="Create project proposal" aria-disabled={!ready} onClick={event => { if (!ready || !proposals.isCurrent()) event.preventDefault(); }} state={state} to={`/app/proposals?project=${encodeURIComponent(projectId)}&create=proposal`}><Plus /></Link>}</div>
    {proposals.isPending || contracts.isPending ? <p role="status">Loading documents…</p> : <>
      {proposals.isError && <p role="alert">{proposals.error.message}<button onClick={() => void proposals.retry()}>Retry proposals</button></p>}
      {contracts.isError && <p role="alert">{contracts.error.message}<button onClick={() => void contracts.retry()}>Retry contracts</button></p>}
      {!proposals.isError && !contracts.isError && !proposalRows.length && !contractRows.length && <div className="project-empty">No documents have been added to this project yet.</div>}
      {!!proposalRows.length && <ul className="client-related-list project-proposals">{proposalRows.map(row => <li key={row.id} data-proposal-id={row.id}><Link onClick={event => { if (!ready || !proposals.isCurrent()) event.preventDefault(); }} state={state} to={`/app/proposals/${encodeURIComponent(row.id)}`}>{row.title}</Link><span>{row.status}{row.archivedAt !== null ? " · Archived" : ""}</span></li>)}</ul>}
      {!!contractRows.length && <ul className="client-related-list project-contracts">{contractRows.map(row => <li key={row.id} data-contract-id={row.id}><Link onClick={event => { if (!ready || !contracts.isCurrent()) event.preventDefault(); }} state={location.state} to={`/app/contracts/${encodeURIComponent(row.id)}`}>{row.title}</Link><span>{row.status}</span></li>)}</ul>}
    </>}
  </section>;
}
