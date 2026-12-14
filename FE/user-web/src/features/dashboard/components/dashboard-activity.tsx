import { formatInstant } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { useRef,useState } from "react";
import { useLocation } from "react-router-dom";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardActivities,type DashboardActivity as Activity } from "../model/dashboard-values";
import { DashboardLink } from "./dashboard-navigation";
import { DashboardStatus } from "./dashboard-status";
const activitySources = ["Projects", "Tasks", "Contracts", "Proposals", "Forms", "Invoices"];
// 기능 : 재조회·이력·접근 변경에서 이전 활동 선택과 메일 초안을 폐기한다.
export function DashboardActivity({ projectId }: { projectId?: string } = {}) { const query = useDashboard(); const location = useLocation(); return <ActivityList projectId={projectId} key={`${query.scope.revision}:${query.version}:${location.key}:${projectId ?? "dashboard"}`} />; }
// 기능 : 실제 저장 사건과 해당 영역의 오류를 구분하고 추가 표시·읽기 전용 목 메일을 제공한다.
function ActivityList({ projectId }: { projectId?: string }) {
  const { t, locale } = useLocale();
  const query = useDashboard(), [limit, setLimit] = useState(20), [email, setEmail] = useState<Activity | null>(null); const rows = query.data ? dashboardActivities(query.data, projectId, locale) : [];
  const selectedEmail = rows.find(row => row.id === email?.id)?.email;
  const location = useLocation();
  const origin = projectId ? { actorId: query.scope.actorId, workspaceId: query.scope.workspaceId, projectId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } : null;
  const mail = useRef<{ row: Activity; at: number } | null>(null), activeMail = mail.current, host = useRef<HTMLElement>(null);
  // 기능 : 현재 읽기의 중복 열기는 무시하고 새 열기에만 독립된 닫기 의도를 만든다.
  function openEmail(row: Activity) { if (!query.isCurrent() || query.error || mail.current?.at === query.dataUpdatedAt) return; mail.current = { row, at: query.dataUpdatedAt }; setEmail(row); }
  // 기능 : 이전 닫기가 새 메일이나 외부 초점을 바꾸지 않게 한다.
  function closeEmail() { if (!query.isCurrent() || !activeMail || mail.current !== activeMail) return; mail.current = null; setEmail(null); }
  // 기능 : 연속 추가 표시를 누적하고 마지막 버튼 제거에도 초점을 유실하지 않는다.
  function more() { if (!query.isCurrent()) return; if (host.current?.contains(document.activeElement)) host.current.focus(); setLimit(previous => previous + 20); }
  return <section ref={host} tabIndex={-1} className={projectId ? "project-linked-activity" : "setup-dashboard-section"} aria-label={t({ key: projectId ? "dash.projectActivity" : "dash.activityRegion" })}>{!projectId && <h2>{t({ key: "dash.activity" })}</h2>}<DashboardStatus sources={activitySources} retryLabel={projectId ? t({ key: "dash.retryActivity" }) : undefined} />{!query.isFetching && !query.error && <><ol className="dashboard-activities">{rows.slice(0, limit).map(row => <li key={row.id} data-activity-id={row.id} data-target-kind={row.targetKind} data-target-id={row.targetId} data-workspace-id={row.workspaceId}><p>{row.path ? <DashboardLink current={query.isCurrent} to={row.path} state={{ ...(origin ? { ...location.state, projectDocumentOrigin: origin, invoiceOrigin: origin } : {}), ...(row.path.includes("?task=") ? { taskPanelEntry: true } : {}) }}>{t({ key: "dash.activitySentence", values: { actor: row.actor, action: row.action, title: row.title } })}</DashboardLink> : t({ key: "dash.activitySentence", values: { actor: row.actor, action: row.action, title: row.title } })}</p><time dateTime={new Date(row.at).toISOString()}>{formatInstant(locale, row.at, "UTC", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })} UTC</time>{row.email && <button onClick={() => openEmail(row)}>{t({ key: "dash.viewEmail" })}</button>}{projectId && row.targetKind === "Form" && row.email && row.path && <DashboardLink className="project-activity-document" current={query.isCurrent} to={row.path} state={{ ...location.state, projectDocumentOrigin: origin }}><span aria-hidden="true" /><div><strong>{row.title}</strong><small>{t({ key: "nav.forms" })}</small></div></DashboardLink>}{!row.path && <small>{t({ key: "dash.targetUnavailable" })}</small>}</li>)}</ol>{!rows.length && query.data && !query.data.errors.some(error => activitySources.includes(error.source)) && <p>{t({ key: "dash.noActivity" })}</p>}{rows.length > limit && <button onClick={more}>{t({ key: "dash.moreActivity" })}</button>}</>}
    {!query.isFetching && !query.error && mail.current?.at === query.dataUpdatedAt && selectedEmail && <Dialog title={t({ key: "dash.email" })} description="" onClose={closeEmail}><p>{t({ key: "dash.emailTo", values: { to: selectedEmail.to } })}</p><h3>{selectedEmail.subject}</h3><p className="dashboard-email">{selectedEmail.message}</p></Dialog>}
  </section>;
}
