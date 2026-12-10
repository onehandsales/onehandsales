import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
import { invoiceBalances } from "../model/invoice-balances";
import { invoiceMoney } from "../model/invoice-values";

// 기능 : 프로젝트 개요의 청구 요약과 추가 버튼을 동일 청구 저장소 및 원래 방문으로 연결한다.
export function ProjectInvoiceSummary({ projectId }: { projectId: string }) {
  const query = useInvoices(); const location = useLocation();
  const totals = invoiceBalances(query.data?.invoices.filter(row => row.projectId === projectId) ?? [], new Date(query.store.now()).toISOString().slice(0, 10));
  const origin = { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, workspaceId: query.scope.workspaceId };
  return <section className="project-summary-box" aria-label="Project invoice summary"><div><h3>Invoices</h3>{query.editable && <Link className="client-round" aria-label="Add Invoices" aria-disabled={!query.prepared || query.isFetching || query.isError} onClick={event => { if (!query.prepared || query.isFetching || query.isError || !query.isCurrent()) event.preventDefault(); }} to={`/app/invoices?create=invoice&project=${encodeURIComponent(projectId)}`} state={{ ...location.state, invoiceOrigin: origin }}><Plus /></Link>}</div>
    {query.isPending ? <p role="status">Loading invoices…</p> : query.isError ? <p role="alert">{query.error.message}<button onClick={() => void query.retry()}>Retry invoices</button></p> : <>{[["Outstanding", totals.outstanding], ["Overdue", totals.overdue], ["Paid & Pending", totals.paid]].map(([label, amount], index) => <p key={label}>{label}<strong className={index === 1 ? "project-orange" : index === 2 ? "project-green" : ""}>{invoiceMoney(Number(amount))}</strong></p>)}</>}
  </section>;
}
