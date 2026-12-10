import { useContracts } from "@/features/contracts";
import { useForms } from "@/features/forms/data-access";
import { useProposals } from "@/features/proposals";
import { FilePenLine, FileText, MoreHorizontal, Plus, Send } from "lucide-react";
import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";

type DocumentCardProps = {
  kind: "Form" | "Proposal" | "Contract"; id: string; title: string; status: string;
  createdAt: number; to: string; state: unknown; ready: boolean; current(): boolean;
};

// 기능 : 같은 프로젝트의 공유 폼·제안서·계약을 실제 원본 ID와 문서 카드로 조합한다.
export function ProjectDocuments({ projectId }: { projectId: string }) {
  const proposals = useProposals(), contracts = useContracts(), forms = useForms(), location = useLocation();
  const proposalRows = proposals.data?.proposals.filter(row => row.projectId === projectId) ?? [];
  const contractRows = contracts.data?.contracts.filter(row => row.basics.projectId === projectId) ?? [];
  const shares = forms.data?.shares.filter(row => row.projectId === projectId) ?? [];
  const responses = forms.data?.responses.filter(row => row.projectId === projectId) ?? [];
  const formIds = new Set([...shares.map(row => row.formId), ...responses.map(row => row.formId)]);
  const formRows = forms.data?.forms.filter(row => formIds.has(row.id)) ?? [];
  const state = { ...location.state, proposalReturnTo: location.pathname + location.search + location.hash, projectDocumentOrigin: { actorId: proposals.scope.actorId, workspaceId: proposals.scope.workspaceId, projectId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } };
  const queries = [proposals, contracts, forms];
  const proposalReady = !proposals.isPending && !proposals.isFetching && !proposals.isError;
  return <section className="project-documents">
    <div className="client-panel-title"><h2>Documents &amp; Links</h2>{proposals.editable && <Link className="client-round" aria-label="Create project proposal" aria-disabled={!proposalReady} onClick={event => { if (!proposalReady || !proposals.isCurrent()) event.preventDefault(); }} state={state} to={`/app/proposals?project=${encodeURIComponent(projectId)}&create=proposal`}><Plus /></Link>}</div>
    {queries.some(query => query.isPending) && <p role="status">Loading documents…</p>}
    {proposals.isError && <p role="alert">{proposals.error.message}<button onClick={() => void proposals.retry()}>Retry proposals</button></p>}
    {contracts.isError && <p role="alert">{contracts.error.message}<button onClick={() => void contracts.retry()}>Retry contracts</button></p>}
    {forms.isError && <p role="alert">{forms.error.message}<button onClick={() => void forms.retry()}>Retry forms</button></p>}
    {queries.every(query => query.isSuccess && !query.isFetching) && !proposalRows.length && !contractRows.length && !formRows.length && <div className="project-empty">No documents have been added to this project yet.</div>}
    {!forms.isError && !!formRows.length && <ul className="project-document-list project-forms">{formRows.map(row => {
      const count = responses.filter(response => response.formId === row.id).length;
      return <DocumentCard key={row.id} kind="Form" id={row.id} title={row.content.title} status={count ? `${count} ${count === 1 ? "Response" : "Responses"}` : "Incomplete"} createdAt={row.createdAt} state={state} to={`/app/forms/${encodeURIComponent(row.id)}?formView=responses`} ready={!forms.isFetching} current={forms.isCurrent} />;
    })}</ul>}
    {!proposals.isError && !!proposalRows.length && <ul className="project-document-list project-proposals">{proposalRows.map(row => <DocumentCard key={row.id} kind="Proposal" id={row.id} title={row.title} status={row.status + (row.archivedAt !== null ? " · Archived" : "")} createdAt={row.createdAt} state={state} to={`/app/proposals/${encodeURIComponent(row.id)}`} ready={proposalReady} current={proposals.isCurrent} />)}</ul>}
    {!contracts.isError && !!contractRows.length && <ul className="project-document-list project-contracts">{contractRows.map(row => <DocumentCard key={row.id} kind="Contract" id={row.id} title={row.title} status={row.status} createdAt={row.createdAt} state={state} to={`/app/contracts/${encodeURIComponent(row.id)}`} ready={!contracts.isFetching} current={contracts.isCurrent} />)}</ul>}
  </section>;
}

// 기능 : 원본 문서 아이콘·종류·상태·생성 날짜를 표시하고 확인된 상세 경로만 연다.
function DocumentCard({ kind, id, title, status, createdAt, to, state, ready, current }: DocumentCardProps) {
  const Icon = kind === "Form" ? FilePenLine : kind === "Proposal" ? Send : FileText;
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(createdAt);
  // 기능 : 현재 문서 조회가 아닌 이전 카드의 이동을 차단한다.
  function follow(event: MouseEvent<HTMLAnchorElement>) { if (!ready || !current()) event.preventDefault(); }
  return <li data-form-id={kind === "Form" ? id : undefined} data-proposal-id={kind === "Proposal" ? id : undefined} data-contract-id={kind === "Contract" ? id : undefined}>
    <Icon className="project-document-icon" size={22} aria-hidden="true" />
    <div><Link to={to} state={state} onClick={follow} aria-disabled={!ready}>{title}</Link><p>{kind} – {status} – <time dateTime={new Date(createdAt).toISOString()} title="Created">{date}</time></p></div>
    <button type="button" disabled aria-label={`${kind} actions for ${title}`} title="Document actions are currently unavailable."><MoreHorizontal size={20} aria-hidden="true" /></button>
  </li>;
}
