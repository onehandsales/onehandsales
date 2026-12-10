import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
import { invoiceBalances } from "../model/invoice-balances";
import { invoiceMoney } from "../model/invoice-values";

// 기능 : 고객 ID에 속한 청구서와 잔액을 같은 저장소에서 조회하고 생성·상세로 연결한다.
export function ClientInvoices({ clientId }: { clientId: string }) {
  const query = useInvoices(); const location = useLocation();
  const rows = query.data?.invoices.filter(row => row.clientId === clientId) ?? [];
  const today = new Date(query.store.now()).toISOString().slice(0, 10);
  const totals = invoiceBalances(rows, today);
  const origin = { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, workspaceId: query.scope.workspaceId };
  return <section className="client-invoices"><div className="client-panel-title"><h2>Invoices</h2><div><span className="client-pill">USD</span>{query.editable && <Link className="client-round" aria-label="Add invoice" aria-disabled={!query.prepared || query.isFetching || query.isError} onClick={event => { if (!query.prepared || query.isFetching || query.isError || !query.isCurrent()) event.preventDefault(); }} to={`/app/invoices?create=invoice&client=${encodeURIComponent(clientId)}`} state={{ ...location.state, invoiceOrigin: origin }}><Plus /></Link>}</div></div>
    {query.isPending ? <p role="status">Loading invoices…</p> : query.isError ? <p role="alert">{query.error.message}<button onClick={() => void query.retry()}>Retry invoices</button></p> : <><div className="client-invoice-totals">{[["Outstanding", totals.outstanding], ["Overdue", totals.overdue], ["Paid / Pending", totals.paid]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{invoiceMoney(Number(value))}</strong></div>)}</div>
      {rows.length ? <ul className="client-related-list">{rows.map(row => <li key={row.id} data-client-invoice={row.id}><Link to={`/app/invoices/${encodeURIComponent(row.id)}`} state={{ ...location.state, invoiceOrigin: origin }} onClick={event => { if (!query.prepared || query.isFetching || query.isError || !query.isCurrent()) event.preventDefault(); }}>Invoice {row.number}</Link><span>{row.status ?? "Invoice"} · {invoiceMoney(row.totalMinor)}</span></li>)}</ul> : <div className="client-empty client-empty-invoices">No invoices yet.</div>}</>}
  </section>;
}
