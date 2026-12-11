import { useLocale } from "@/lib/i18n/use-locale";
import { formatMoney } from "@/lib/i18n/formatters";
import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useBookkeeping } from "../hooks/use-bookkeeping";

// 기능 : 프로젝트 비용은 같은 장부에서 통화별로 집계하고 해당 프로젝트의 비용 생성으로 연결한다.
export function ProjectExpenseSummary({ projectId }: { projectId: string }) {
  const { t, locale } = useLocale();
  const query = useBookkeeping(); const location = useLocation();
  const rows = query.data?.expenses.filter(row => row.projectId === projectId && !row.personal) ?? [];
  const currencies = [...new Set(rows.map(row => row.currency))];
  const search = new URLSearchParams(location.search); search.set("create", "expense"); search.set("expenseProject", projectId);
  return <section className="project-summary-box" aria-label={t({ key: "projectDetail.expenseSummary" })}><div><h3>{t({ key: "projectDetail.expenses" })}</h3>{query.editable && <Link className="client-round" aria-label={t({ key: "projectDetail.addExpenses" })} onClick={event => { if (!query.entry.isCurrent()) event.preventDefault(); }} to={{ pathname: location.pathname, search: search.toString(), hash: location.hash }} state={location.state}><Plus /></Link>}</div>
    {query.isPending ? <p role="status">{t({ key: "projectDetail.expenseLoading" })}</p> : query.isError ? <p role="alert">{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void query.retry()}>{t({ key: "projectDetail.expenseRetry" })}</button></p> : (["projectDetail.total", "projectDetail.nonReimbursed", "projectDetail.reimbursed"] as const).map((label, index) => <p key={label}>{t({ key: label })}<strong className={index === 1 ? "project-orange" : index === 2 ? "project-green" : ""}>{currencies.length ? currencies.map(currency => formatMoney(locale, rows.filter(row => row.currency === currency && (index === 0 || row.reimbursed === (index === 2))).reduce((sum, row) => sum + row.amountMinor, 0) / 100, currency)).join(" / ") : formatMoney(locale, 0, "USD")}</strong></p>)}
  </section>;
}
