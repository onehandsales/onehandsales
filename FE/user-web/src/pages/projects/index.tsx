import { formatProjectNotice, type ProjectNotice } from "@/features/projects";
import { useLocale } from "@/lib/i18n/use-locale";
import { DashboardActivity } from "@/features/dashboard";
import { ProjectExpenseSummary } from "@/features/bookkeeping";
import { Dialog } from "@/components/ui/dialog";
import { ViewedObject } from "@/features/global-search";
import { CollaborationProject,CollaborationProjects } from "@/features/invitations";
import { ProjectInvoices, ProjectTimesheets, ProjectInvoiceSummary, useInvoices, invoiceBalances } from "@/features/invoices";
import { invitationAccess,usePreviewEnvironment } from "@/features/preview";
import { ProjectActivity,ProjectDetail,ProjectDirectory,ProjectTimePanel,projectDuration,useProjectEntry,useProjects } from "@/features/projects";
import { projectBillingSummary } from "@/features/projects/model/project-settings";
import { ProjectDocuments } from "./project-documents";
import { ProjectTaskSummary,TaskBoard,useTasks } from "@/features/tasks";
import "@/styles/collaboration.css";
import "@/styles/invoices.css";
import "@/styles/projects.css";
import "@/styles/tasks.css";
import { useEffect,useRef,useState } from "react";
import { Link,useLocation,useNavigate,useNavigationType,useParams,useSearchParams } from "react-router-dom";
// 기능 : 고객·전체·초대 접근의 같은 프로젝트 원본을 실제 경로에 조합한다.
export function ProjectsPage() {
  const query = useProjects(); const tasks = useTasks(); const [params] = useSearchParams(); const { projectId } = useParams(); const { state } = usePreviewEnvironment(); const access = invitationAccess(state); const location = useLocation(); const navigate = useNavigate(); const entry = useProjectEntry(); const [notice, setNotice] = useState<{ title: ProjectNotice; key: string; id: number } | null>(null); const noticeId = useRef(0); const [dismissed, setDismissed] = useState(""); const visibleNotice = notice?.key === entry.key ? notice : null;
  // 기능 : 경로를 떠나면 이전 화면의 인계 안내를 닫는다.
  useEffect(function clearNotice() { noticeId.current++; setNotice(null); }, [entry.key]);
  // 기능 : 현재 프로젝트 방문에서 요청한 로컬 안내만 연다.
  function showNotice(title: ProjectNotice) { if (entry.isCurrent()) setNotice({ title, key: entry.key, id: ++noticeId.current }); }
  // 기능 : 이전 안내의 닫기 이벤트가 새 안내를 닫지 못하게 한다.
  function closeNotice() { if (!entry.isCurrent() || !visibleNotice || visibleNotice.id !== noticeId.current) return; noticeId.current++; setNotice(null); }
  const project = query.data?.find(item => item.id === projectId);
  // 기능 : 시간 행은 원래 탭·외부 query·hash·이력 상태를 유지하며 동일 작업 ID의 패널을 연다.
  function openTask(id: string) { if (!entry.isCurrent()) return; const next = new URLSearchParams(params); next.set("task", id); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: { ...location.state, taskPanelEntry: true }, preventScrollReset: true }); }
  const taskNames = Object.fromEntries((tasks.data ?? []).map(task => [task.id, task.title]));
  const taskBoard = project ? <TaskBoard projectId={project.id} /> : null;
  const { t, locale } = useLocale();
  const taskSummary = project ? <ProjectTaskSummary projectId={project.id} /> : null;
  const navigationType = useNavigationType();
  const created = (location.state as { createdProjectId?: string } | null)?.createdProjectId;
  // 기능 : 프로젝트 수정 성공은 이전 생성 알림을 대체하고 닫은 뒤에도 재생하지 않는다.
  function consumeCreationNotice() { if (entry.isCurrent() && created) setDismissed(created); }
  const accepted = (location.state as { invitationAccepted?: string; invitationRegistration?: boolean } | null);
  return <section className="projects-page">{projectId && project && !query.isFetching && !query.isError && <ViewedObject kind="Project" id={project.id}/>}{query.isPending ? <p role="status" className="clients-read-state">{t({ key: "project.loading" })}</p> : query.isError ? <div className="clients-read-state" role="alert"><h1>{t({ key: "project.unavailable" })}</h1><p>{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}</p><button onClick={() => void query.refetch()}>{t({ key: "project.retry" })}</button></div> : projectId ? project ? access ? <CollaborationProject project={project} taskBoard={taskBoard} taskSummary={taskSummary} unbilled={projectDuration((project.recordedOverview?.unbilledSeconds ?? 0) + projectBillingSummary(project, "unbilled").seconds)} billed={projectDuration((project.recordedOverview?.billedSeconds ?? 0) + projectBillingSummary(project, "billed").seconds)} activity={<ProjectActivity project={project} />} timePanel={<ProjectTimePanel project={project} onUnavailable={showNotice} taskNames={taskNames} onTask={openTask} restricted />} /> : <ProjectDetail activity={<DashboardActivity projectId={project.id} />} expenseSummary={<ProjectExpenseSummary projectId={project.id} />} invoiceSummary={<ProjectInvoiceSummary projectId={project.id} />} timesheets={<ProjectTimesheets projectId={project.id} />} invoices={<ProjectInvoices projectId={project.id} />} documents={<ProjectDocuments projectId={project.id} />} key={`${query.scope.actorId}:${query.scope.workspaceId}:${query.scope.revision}:${project.id}`} project={project} onUnavailable={showNotice} onUpdated={consumeCreationNotice} taskBoard={taskBoard} taskSummary={taskSummary} taskNames={taskNames} onTask={openTask} /> : <div className="clients-read-state"><h1>{t({ key: "projectDetail.missingTitle" })}</h1><p>{t({ key: "project.missing" })}</p><Link to="/app/projects">{t({ key: "project.returnList" })}</Link></div> : access ? <CollaborationProjects key={location.key} projects={query.data} /> : <ProjectDirectoryWithBalances key={`${query.scope.actorId}:${query.scope.workspaceId}:${query.scope.revision}`} projects={query.data} onUnavailable={showNotice} />}
    {visibleNotice && <Dialog title={formatProjectNotice(locale, visibleNotice.title)} onClose={closeNotice}><p>{t({ key: "project.actionUnavailable" })}</p><button type="button" onClick={closeNotice}>{t({ key: projectId ? "project.returnProject" : "project.returnList" })}</button></Dialog>}
    {created && query.data?.some(item => item.id === created) && (!projectId || projectId === created) && created !== dismissed && navigationType !== "POP" && <div className="client-notice" role="status">✓ {t({ key: "project.created" })}<button aria-label={t({ key: "project.dismissCreated" })} onClick={() => setDismissed(created)}>×</button></div>}
    {access && accepted?.invitationAccepted === access.teamRowId && accepted.invitationAccepted !== dismissed && <div className="collaboration-notice" role="status"><span aria-hidden="true">✓</span> {t({ key: accepted.invitationRegistration ? "team.acceptedNew" : "team.accepted" })}<button type="button" aria-label={t({ key: "team.dismissAccepted" })} onClick={() => setDismissed(accepted.invitationAccepted ?? "")}>×</button></div>}
  </section>;
}

// 기능 : 프로젝트 표의 금액은 저장된 청구서에서 읽으며 조회 중 값을 확정된 0으로 표시하지 않는다.
function ProjectDirectoryWithBalances({ projects, onUnavailable }: { projects: import("@/features/projects").ProjectView[]; onUnavailable: (notice: ProjectNotice) => void }) {
  const { t, locale } = useLocale();
  const query = useInvoices();
  const today = new Date(query.store.now()).toISOString().slice(0, 10);
  const rows = projects.map(project => {
    const totals = invoiceBalances(query.data?.invoices.filter(row => row.projectId === project.id) ?? [], today);
    return { ...project, money: { ...project.money, dueMinor: query.isPending || query.isError ? NaN : totals.outstanding + totals.overdue, paidMinor: query.isPending || query.isError ? NaN : totals.paid } };
  });
  return <>{query.isError && <p role="alert">{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}<button onClick={() => void query.retry()}>{t({ key: "project.retryBalances" })}</button></p>}<ProjectDirectory projects={rows} onUnavailable={onUnavailable} /></>;
}
