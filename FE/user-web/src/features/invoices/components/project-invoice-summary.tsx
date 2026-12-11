import { useLocale } from "@/lib/i18n/use-locale";
import { formatMoney } from "@/lib/i18n/formatters";
import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
import { invoiceBalances } from "../model/invoice-balances";

// 기능 : 프로젝트 개요의 청구 요약과 추가 버튼을 동일 청구 저장소 및 원래 방문으로 연결한다.
export function ProjectInvoiceSummary({ projectId }: { projectId: string }) {
  const { t, locale } = useLocale();
  const query = useInvoices(); const location = useLocation();
  const totals = invoiceBalances(query.data?.invoices.filter(row => row.projectId === projectId) ?? [], new Date(query.store.now()).toISOString().slice(0, 10));
  const origin = { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, workspaceId: query.scope.workspaceId };
  return <section className="project-summary-box" aria-label={t({ key: "projectDetail.invoiceSummary" })}><div><h3>{t({ key: "page.invoices" })}</h3>{query.editable && <Link className="client-round" aria-label={t({ key: "projectDetail.addInvoices" })} aria-disabled={!query.prepared || query.isFetching || query.isError} onClick={event => { if (!query.prepared || query.isFetching || query.isError || !query.isCurrent()) event.preventDefault(); }} to={`/app/invoices?create=invoice&project=${encodeURIComponent(projectId)}`} state={{ ...location.state, invoiceOrigin: origin }}><Plus /></Link>}</div>
    {query.isPending ? <p role="status">{t({ key: "projectDetail.invoiceLoading" })}</p> : query.isError ? <p role="alert">{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void query.retry()}>{t({ key: "projectDetail.invoiceRetry" })}</button></p> : <>{([["projectDetail.outstanding", totals.outstanding], ["projectDetail.overdue", totals.overdue], ["projectDetail.paidPending", totals.paid]] as const).map(([label, amount], index) => <p key={label}>{t({ key: label })}<strong className={index === 1 ? "project-orange" : index === 2 ? "project-green" : ""}>{formatMoney(locale, amount / 100, "USD")}</strong></p>)}</>}
  </section>;
}
