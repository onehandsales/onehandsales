import { useLocale } from "@/lib/i18n/use-locale";
import { formatMoney } from "@/lib/i18n/formatters";
import { invoiceStatusLabels } from "../model/invoice-status-labels";
import { Link, useLocation } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
// 기능 : 프로젝트 청구서는 동일 저장소의 문서 ID를 조회하고 다른 프로젝트의 행을 섞지 않는다.
export function ProjectInvoices({ projectId }: { projectId: string }) {
  const { t, locale } = useLocale();
  const query = useInvoices(); const location = useLocation();
  const search = new URLSearchParams(location.search); search.delete("tab"); search.set("project", projectId);
  const invoices = query.data?.invoices.filter(row => row.projectId === projectId) ?? [];
  const origin = { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, workspaceId: query.scope.workspaceId };
  return <section className="project-invoices"><h3>{t({ key: "page.invoices" })}</h3>{query.isPending ? <p role="status">{t({ key: "projectDetail.invoiceLoading" })}</p> : query.isError ? <p role="alert">{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void query.retry()}>{t({ key: "projectDetail.invoiceRetry" })}</button></p> : <>{invoices.map(row => <p key={row.id} data-invoice-id={row.id}>{<Link onClick={event => { if (!query.isCurrent()) event.preventDefault(); }} to={{ pathname: `/app/invoices/${encodeURIComponent(row.id)}`, search: search.toString(), hash: location.hash }} state={{ ...location.state, invoiceOrigin: origin }}>{t({ key: "projectDetail.invoiceNumber", values: { number: row.number } })}</Link>} · {formatMoney(locale, row.totalMinor / 100, row.currency)}{row.status ? ` · ${t({ key: invoiceStatusLabels[row.status] })}` : ""} · {t({ key: "projectDetail.invoicePaid", values: { value: formatMoney(locale, row.paidMinor / 100, row.currency) } })} · {t({ key: "projectDetail.invoiceBalance", values: { value: formatMoney(locale, (row.totalMinor - row.paidMinor) / 100, row.currency) } })}</p>)}{invoices.length === 0 && <p>{t({ key: "clientRelated.noInvoices" })}</p>}{query.editable && <Link onClick={event => { if (!query.isCurrent()) event.preventDefault(); }} to={{ pathname: "/app/invoices", search: `${search}&create=invoice`, hash: location.hash }} state={{ ...location.state, invoiceOrigin: origin }}>{t({ key: "projectDetail.newInvoice" })}</Link>}</>}</section>;
}
