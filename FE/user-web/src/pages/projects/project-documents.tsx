import { useLocale } from "@/lib/i18n/use-locale";
import { formatInstant } from "@/lib/i18n/formatters";
import { useContracts } from "@/features/contracts";
import { useForms } from "@/features/forms/data-access";
import { useProposals } from "@/features/proposals";
import { FilePenLine, FileText, MoreHorizontal, Plus, Send } from "lucide-react";
import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";

const documentStatuses = { Drafted: "projectDetail.drafted", Sent: "projectDetail.sent", Accepted: "projectDetail.accepted", Finalized: "projectDetail.finalized" } as const;
const proposalStatuses = { Drafted: "proposal.drafted", Sent: "proposal.sentStatus", Accepted: "proposal.acceptedStatus" } as const;
const documentKinds = { Form: "create.form", Proposal: "create.proposal", Contract: "create.contract" } as const;

type DocumentCardProps = {
  kind: "Form" | "Proposal" | "Contract"; id: string; title: string; status: string;
  createdAt: number; to: string; state: unknown; ready: boolean; current(): boolean;
};

// 기능 : 같은 프로젝트의 공유 폼·제안서·계약을 실제 원본 ID와 문서 카드로 조합한다.
export function ProjectDocuments({ projectId }: { projectId: string }) {
  const { t, locale } = useLocale();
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
  const contractReady = !contracts.isPending && !contracts.isFetching && !contracts.isError;
  return <section className="project-documents">
    <div className="client-panel-title">
      <h2>{t({ key: "projectDetail.documents" })}</h2>
      <div className="project-document-actions">
        {contracts.editable && <Link className="client-secondary project-document-create" aria-disabled={!contractReady}
          onClick={event => { if (!contractReady || !contracts.isCurrent()) event.preventDefault(); }}
          state={state} to={`/app/contracts?project=${encodeURIComponent(projectId)}&create=contract`}>
          <Plus size={16} aria-hidden="true" />{t({ key: "contract.new" })}
        </Link>}
        {proposals.editable && <Link className="client-secondary project-document-create" aria-label={t({ key: "projectDetail.newProposal" })}
          aria-disabled={!proposalReady} onClick={event => { if (!proposalReady || !proposals.isCurrent()) event.preventDefault(); }}
          state={state} to={`/app/proposals?project=${encodeURIComponent(projectId)}&create=proposal`}>
          <Plus size={16} aria-hidden="true" />{t({ key: "projectDetail.newProposal" })}
        </Link>}
      </div>
    </div>
    {queries.some(query => query.isPending) && <p role="status">{t({ key: "projectDetail.documentsLoading" })}</p>}
    {proposals.isError && <p role="alert">{locale === "en" ? proposals.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void proposals.retry()}>{t({ key: "projectDetail.retryProposals" })}</button></p>}
    {contracts.isError && <p role="alert">{locale === "en" ? contracts.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void contracts.retry()}>{t({ key: "projectDetail.retryContracts" })}</button></p>}
    {forms.isError && <p role="alert">{locale === "en" ? forms.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void forms.retry()}>{t({ key: "projectDetail.retryForms" })}</button></p>}
    {queries.every(query => query.isSuccess && !query.isFetching) && !proposalRows.length && !contractRows.length && !formRows.length && <div className="project-empty">{t({ key: "projectDetail.emptyDocs" })}</div>}
    {!forms.isError && !!formRows.length && <ul className="project-document-list project-forms">{formRows.map(row => {
      const count = responses.filter(response => response.formId === row.id).length;
      return <DocumentCard key={row.id} kind="Form" id={row.id} title={row.content.title} status={count > 1 ? t({ key: "projectDetail.responses", values: { count } }) : t({ key: count === 1 ? "projectDetail.response" : "projectDetail.incomplete" })} createdAt={row.createdAt} state={state} to={`/app/forms/${encodeURIComponent(row.id)}?formView=responses`} ready={!forms.isFetching} current={forms.isCurrent} />;
    })}</ul>}
    {!proposals.isError && !!proposalRows.length && <ul className="project-document-list project-proposals">{proposalRows.map(row => <DocumentCard key={row.id} kind="Proposal" id={row.id} title={row.title} status={t({ key: proposalStatuses[row.status] }) + (row.archivedAt !== null ? ` · ${t({ key: "projectDetail.archived" })}` : "")} createdAt={row.createdAt} state={state} to={`/app/proposals/${encodeURIComponent(row.id)}`} ready={proposalReady} current={proposals.isCurrent} />)}</ul>}
    {!contracts.isError && !!contractRows.length && <ul className="project-document-list project-contracts">{contractRows.map(row => <DocumentCard key={row.id} kind="Contract" id={row.id} title={row.title} status={t({ key: documentStatuses[row.status] })} createdAt={row.createdAt} state={state} to={`/app/contracts/${encodeURIComponent(row.id)}`} ready={!contracts.isFetching} current={contracts.isCurrent} />)}</ul>}
  </section>;
}

// 기능 : 원본 문서 아이콘·종류·상태·생성 날짜를 표시하고 확인된 상세 경로만 연다.
function DocumentCard({ kind, id, title, status, createdAt, to, state, ready, current }: DocumentCardProps) {
  const Icon = kind === "Form" ? FilePenLine : kind === "Proposal" ? Send : FileText;
  const { t, locale } = useLocale();
  const name = t({ key: documentKinds[kind] });
  const date = formatInstant(locale, createdAt, "UTC", { month: "short", day: "numeric", year: "numeric" });
  // 기능 : 현재 문서 조회가 아닌 이전 카드의 이동을 차단한다.
  function follow(event: MouseEvent<HTMLAnchorElement>) { if (!ready || !current()) event.preventDefault(); }
  return <li data-form-id={kind === "Form" ? id : undefined} data-proposal-id={kind === "Proposal" ? id : undefined} data-contract-id={kind === "Contract" ? id : undefined}>
    <Icon className="project-document-icon" size={22} aria-hidden="true" />
    <div><Link to={to} state={state} onClick={follow} aria-disabled={!ready}>{title}</Link><p>{name} – {status} – <time dateTime={new Date(createdAt).toISOString()} title={t({ key: "projectDetail.created" })}>{date}</time></p></div>
    <button type="button" disabled aria-label={t({ key: "projectDetail.docActions", values: { kind: name, name: title } })} title={t({ key: "projectDetail.docActionsUnavailable" })}><MoreHorizontal size={20} aria-hidden="true" /></button>
  </li>;
}
