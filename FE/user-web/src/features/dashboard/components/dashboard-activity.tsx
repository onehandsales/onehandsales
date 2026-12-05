import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardActivities, type DashboardActivity as Activity } from "../model/dashboard-values";
import { DashboardStatus } from "./dashboard-status";
import { DashboardLink } from "./dashboard-navigation";
const activitySources = ["Projects", "Tasks", "Contracts", "Proposals", "Forms", "Invoices"];
// 기능 : 재조회·이력·접근 변경에서 이전 활동 선택과 메일 초안을 폐기한다.
export function DashboardActivity() { const query = useDashboard(); const location = useLocation(); return <ActivityList key={`${query.scope.revision}:${query.version}:${location.key}`} />; }
// 기능 : 실제 저장 사건과 해당 영역의 오류를 구분하고 추가 표시·읽기 전용 목 메일을 제공한다.
function ActivityList() {
  const query = useDashboard(), [limit, setLimit] = useState(20), [email, setEmail] = useState<Activity | null>(null); const rows = query.data ? dashboardActivities(query.data) : [];
  const mail = useRef<{ row: Activity; at: number } | null>(null), activeMail = mail.current, host = useRef<HTMLElement>(null);
  // 기능 : 현재 읽기의 중복 열기는 무시하고 새 열기에만 독립된 닫기 의도를 만든다.
  function openEmail(row: Activity) { if (!query.isCurrent() || query.error || mail.current?.at === query.dataUpdatedAt) return; mail.current = { row, at: query.dataUpdatedAt }; setEmail(row); }
  // 기능 : 이전 닫기가 새 메일이나 외부 초점을 바꾸지 않게 한다.
  function closeEmail() { if (!query.isCurrent() || !activeMail || mail.current !== activeMail) return; mail.current = null; setEmail(null); }
  // 기능 : 연속 추가 표시를 누적하고 마지막 버튼 제거에도 초점을 유실하지 않는다.
  function more() { if (!query.isCurrent()) return; if (host.current?.contains(document.activeElement)) host.current.focus(); setLimit(previous => previous + 20); }
  return <section ref={host} tabIndex={-1} className="setup-dashboard-section" aria-label="Dashboard activity"><h2>Activity</h2><DashboardStatus sources={activitySources} />{!query.isFetching && !query.error && <><ol className="dashboard-activities">{rows.slice(0, limit).map(row => <li key={row.id} data-activity-id={row.id} data-target-kind={row.targetKind} data-target-id={row.targetId} data-workspace-id={row.workspaceId}><p>{row.actor} {row.action} {row.path ? <DashboardLink current={query.isCurrent} to={row.path} state={row.path.includes("?task=") ? { taskPanelEntry: true } : {}}><strong>{row.title}</strong></DashboardLink> : <strong>{row.title}</strong>}.</p><time dateTime={new Date(row.at).toISOString()}>{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(row.at)} UTC</time>{row.email && <button onClick={() => openEmail(row)}>View Email</button>}{!row.path && <small>Target unavailable or archived</small>}</li>)}</ol>{!rows.length && query.data && !query.data.errors.some(error => activitySources.includes(error.source)) && <p>No activity yet.</p>}{rows.length > limit && <button onClick={more}>Load more activity</button>}</>}
    {!query.isFetching && !query.error && mail.current?.at === query.dataUpdatedAt && email?.email && <Dialog title="Local email record" description="Stored mock message only. No email was delivered." onClose={closeEmail}><p>To: {email.email.to}</p><h3>{email.email.subject}</h3><p className="dashboard-email">{email.email.message}</p><small>{email.id}</small></Dialog>}
  </section>;
}
