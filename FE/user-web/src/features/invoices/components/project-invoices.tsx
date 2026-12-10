import { Link, useLocation } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
import { invoiceMoney } from "../model/invoice-values";
// 기능 : 프로젝트 청구서는 동일 저장소의 문서 ID를 조회하고 다른 프로젝트의 행을 섞지 않는다.
export function ProjectInvoices({ projectId }: { projectId: string }) {
  const query = useInvoices(); const location = useLocation();
  const search = new URLSearchParams(location.search); search.delete("tab"); search.set("project", projectId);
  const origin = { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, workspaceId: query.scope.workspaceId };
  return <section className="project-invoices"><h3>Invoices</h3>{query.isPending ? <p role="status">Loading invoices…</p> : query.isError ? <p role="alert">{query.error.message}<button onClick={() => void query.retry()}>Retry invoices</button></p> : <>{query.data?.invoices.filter(row => row.projectId === projectId).map(row => <p key={row.id} data-invoice-id={row.id}>{<Link onClick={event => { if (!query.isCurrent()) event.preventDefault(); }} to={{ pathname: `/app/invoices/${encodeURIComponent(row.id)}`, search: search.toString(), hash: location.hash }} state={{ ...location.state, invoiceOrigin: origin }}>Invoice {row.number}</Link>} · {invoiceMoney(row.totalMinor)}{row.status ? ` · ${row.status}` : ""} · Paid {invoiceMoney(row.paidMinor)} · Balance {invoiceMoney(row.totalMinor - row.paidMinor)}</p>)}{query.editable && <Link onClick={event => { if (!query.isCurrent()) event.preventDefault(); }} to={{ pathname: "/app/invoices", search: `${search}&create=invoice`, hash: location.hash }} state={{ ...location.state, invoiceOrigin: origin }}>New Invoice</Link>}</>}</section>;
}
