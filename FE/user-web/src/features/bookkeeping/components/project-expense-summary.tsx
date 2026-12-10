import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useBookkeeping } from "../hooks/use-bookkeeping";
import { ledgerMoney } from "../model/bookkeeping-values";

// 기능 : 프로젝트 비용은 같은 장부에서 통화별로 집계하고 해당 프로젝트의 비용 생성으로 연결한다.
export function ProjectExpenseSummary({ projectId }: { projectId: string }) {
  const query = useBookkeeping(); const location = useLocation();
  const rows = query.data?.expenses.filter(row => row.projectId === projectId && !row.personal) ?? [];
  const currencies = [...new Set(rows.map(row => row.currency))];
  const search = new URLSearchParams(location.search); search.set("create", "expense"); search.set("expenseProject", projectId);
  return <section className="project-summary-box" aria-label="Project expense summary"><div><h3>Expenses</h3>{query.editable && <Link className="client-round" aria-label="Add Expenses" onClick={event => { if (!query.entry.isCurrent()) event.preventDefault(); }} to={{ pathname: location.pathname, search: search.toString(), hash: location.hash }} state={location.state}><Plus /></Link>}</div>
    {query.isPending ? <p role="status">Loading expenses…</p> : query.isError ? <p role="alert">{query.error.message}<button onClick={() => void query.retry()}>Retry expenses</button></p> : ["Total", "Non-Reimbursed", "Reimbursed"].map((label, index) => <p key={label}>{label}<strong className={index === 1 ? "project-orange" : index === 2 ? "project-green" : ""}>{currencies.length ? currencies.map(currency => ledgerMoney(rows.filter(row => row.currency === currency && (index === 0 || row.reimbursed === (index === 2))).reduce((sum, row) => sum + row.amountMinor, 0), currency)).join(" / ") : ledgerMoney(0, "USD")}</strong></p>)}
  </section>;
}
