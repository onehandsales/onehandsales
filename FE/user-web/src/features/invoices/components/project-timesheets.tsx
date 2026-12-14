import { useLocale } from "@/lib/i18n/use-locale";
import { formatNumber } from "@/lib/i18n/formatters";
import { invoiceStatusLabels } from "../model/invoice-status-labels";
import { Link, useLocation } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
// 기능 : 프로젝트의 저장된 청구서에 포함된 시간표를 동일 문서 ID로 연결한다.
export function ProjectTimesheets({ projectId }: { projectId: string }) {
  const { t, locale } = useLocale();
  const query = useInvoices(); const location = useLocation(); const documents = query.data?.documents.filter(row => row.projectId === projectId && row.content.items.some(item => item.time?.length)) ?? [];
  const origin = { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, workspaceId: query.scope.workspaceId };
  if (query.isPending) return <p role="status">{t({ key: "projectDetail.loadingTimesheets" })}</p>;
  if (query.isError) return <p role="alert">{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void query.retry()}>{t({ key: "projectDetail.retryTimesheets" })}</button></p>;
  return documents.length ? <ul className="client-related-list">{documents.map(row => <li key={row.id}><Link to={`/app/invoices/${encodeURIComponent(row.id)}`} state={{ ...location.state, invoiceOrigin: origin }} onClick={event => { if (!query.isCurrent()) event.preventDefault(); }}>{t({ key: "projectDetail.invoiceNumber", values: { number: row.number } })}</Link><span>{t({ key: "projectDetail.hours", values: { value: formatNumber(locale, row.content.items.flatMap(item => item.time ?? []).reduce((sum, time) => sum + time.seconds, 0) / 3600, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) } })} · {t({ key: invoiceStatusLabels[row.status] })}</span></li>)}</ul> : <div>{t({ key: "projectDetail.noTimesheets" })}</div>;
}
