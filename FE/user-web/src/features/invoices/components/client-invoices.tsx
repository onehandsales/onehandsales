import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { formatMoney } from "@/lib/i18n/formatters";
import { Plus } from "lucide-react";
import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
import { invoiceBalances } from "../model/invoice-balances";
const statusKeys = { Drafted: "status.draft", Scheduled: "status.scheduled", Sent: "status.sent", Paid: "status.paid" } as const;

// 기능 : 고객 ID에 속한 청구서와 잔액을 같은 저장소에서 조회하고 생성·상세로 연결한다.
export function ClientInvoices({ clientId }: { clientId: string }) {
  const { t, locale } = useLocale();
  const query = useInvoices(); const location = useLocation();
  const rows = query.data?.invoices.filter(row => row.clientId === clientId) ?? [];
  const today = new Date(query.store.now()).toISOString().slice(0, 10);
  const totals = invoiceBalances(rows, today);
  const origin = { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, workspaceId: query.scope.workspaceId, actorId: query.scope.actorId };
  // 기능 : 조회 준비와 현재 방문을 검증한 뒤 같은 고객의 청구서 생성·상세로 이동한다.
  function guardInvoiceLink(event: MouseEvent<HTMLAnchorElement>) {
    if (!query.prepared || query.isFetching || query.isError || !query.isCurrent()) event.preventDefault();
  }
  return <section className="client-invoices"><div className="client-panel-title"><h2>{t({ key: "clientRelated.invoices" })}</h2><div><span className="client-pill">USD</span>{query.editable && <Link className="client-round" aria-label={t({ key: "clientRelated.addInvoice" })} aria-disabled={!query.prepared || query.isFetching || query.isError} onClick={guardInvoiceLink} to={`/app/invoices?create=invoice&client=${encodeURIComponent(clientId)}`} state={{ ...location.state, invoiceOrigin: origin }}><Plus aria-hidden="true" /></Link>}</div></div>
    {query.isPending ? <p role="status">{t({ key: "clientRelated.invoicesLoading" })}</p> : query.isError ? <p role="alert">{t({ key: "clientRelated.invoicesError" })}<Button variant="secondary" pending={query.isFetching} onClick={() => void query.retry()}>{t({ key: "clientRelated.invoicesRetry" })}</Button></p> : <><div className="client-invoice-totals">{([["outstanding", totals.outstanding], ["overdue", totals.overdue], ["paid", totals.paid]] as const).map(([label, value]) => <div key={label}><span>{t({ key: `clientRelated.${label}` })}</span><strong>{formatMoney(locale, value / 100, "USD")}</strong></div>)}</div>
      {rows.length ? <ul className="client-related-list">{rows.map(row => <li key={row.id} data-client-invoice={row.id}><Link to={`/app/invoices/${encodeURIComponent(row.id)}`} state={{ ...location.state, invoiceOrigin: origin }} onClick={guardInvoiceLink}>{t({ key: "clientRelated.invoiceTitle", values: { number: row.number } })}</Link><span>{t({ key: row.status ? statusKeys[row.status] : "search.kind.Invoice" })} · {formatMoney(locale, row.totalMinor / 100, row.currency)}</span></li>)}</ul> : <div className="client-empty client-empty-invoices">{t({ key: "clientRelated.noInvoices" })}</div>}</>}
  </section>;
}
