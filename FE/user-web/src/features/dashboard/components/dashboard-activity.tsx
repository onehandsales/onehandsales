import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardActivities, type DashboardActivity as Activity } from "../model/dashboard-values";
import { DashboardStatus } from "./dashboard-status";
import { DashboardLink } from "./dashboard-navigation";
// 기능 : 재조회·이력·접근 변경에서 이전 활동 선택과 메일 초안을 폐기한다.
export function DashboardActivity() { const query = useDashboard(); const location = useLocation(); return <ActivityList key={`${query.scope.revision}:${query.version}:${location.key}`} />; }
// 기능 : 실제 저장 사건을 안정적으로 정렬하고 추가 표시·읽기 전용 목 메일을 제공한다.
function ActivityList() {
  const query = useDashboard(), [limit, setLimit] = useState(20), [email, setEmail] = useState<Activity | null>(null); const rows = query.data ? dashboardActivities(query.data) : [];
  return <section className="setup-dashboard-section" aria-label="Dashboard activity"><h2>Activity</h2><DashboardStatus sources={["Projects", "Tasks", "Contracts", "Proposals", "Forms", "Invoices"]} />{!query.isFetching && <><ol className="dashboard-activities">{rows.slice(0, limit).map(row => <li key={row.id} data-activity-id={row.id} data-target-kind={row.targetKind} data-target-id={row.targetId} data-workspace-id={row.workspaceId}><p>{row.actor} {row.action} {row.path ? <DashboardLink to={row.path} state={row.path.includes("?task=") ? { taskPanelEntry: true } : {}}><strong>{row.title}</strong></DashboardLink> : <strong>{row.title}</strong>}.</p><time dateTime={new Date(row.at).toISOString()}>{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(row.at)} UTC</time>{row.email && <button onClick={() => setEmail(row)}>View Email</button>}{!row.path && <small>Target unavailable or archived</small>}</li>)}</ol>{!rows.length && !query.data?.errors.length && <p>No activity yet.</p>}{rows.length > limit && <button onClick={() => setLimit(limit + 20)}>Load more activity</button>}</>}
    {email?.email && <Dialog title="Local email record" description="Stored mock message only. No email was delivered." onClose={() => setEmail(null)}><p>To: {email.email.to}</p><h3>{email.email.subject}</h3><p className="dashboard-email">{email.email.message}</p><small>{email.id}</small></Dialog>}
  </section>;
}
