import { ViewedObject } from "@/features/global-search";
import { ProjectInvoices } from "@/features/invoices";
import "@/styles/invoices.css";
import { ProjectContracts } from "@/features/contracts";
import { ProjectProposals } from "@/features/proposals";
import { projectBillingSummary } from "@/features/projects/model/project-settings";
import { TaskBoard, TaskTools, ProjectTaskSummary, useTasks } from "@/features/tasks";
import "@/styles/tasks.css";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
import { CollaborationProject, CollaborationProjects } from "@/features/invitations";
import { ProjectActivity, ProjectDirectory, ProjectDetail, ProjectTools, useProjects, ProjectTimePanel, projectDuration } from "@/features/projects";
import "@/styles/projects.css";
import "@/styles/collaboration.css";
// 기능 : 고객·전체·초대 접근의 같은 프로젝트 원본을 실제 경로에 조합한다.
export function ProjectsPage() {
  const query = useProjects(); const tasks = useTasks(); const [params] = useSearchParams(); const { projectId } = useParams(); const { state } = usePreviewEnvironment(); const access = invitationAccess(state); const location = useLocation(); const navigate = useNavigate(); const [notice, setNotice] = useState(""); const [dismissed, setDismissed] = useState("");
  // 기능 : 경로를 떠나면 이전 화면의 인계 안내를 닫는다.
  useEffect(function closeNotice() { setNotice(""); }, [location.key]);
  const project = query.data?.find(item => item.id === projectId);
  // 기능 : 시간 행은 원래 탭·외부 query·hash·이력 상태를 유지하며 동일 작업 ID의 패널을 연다.
  function openTask(id: string) { const next = new URLSearchParams(params); next.set("task", id); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: { ...location.state, taskPanelEntry: true }, preventScrollReset: true }); }
  const taskNames = Object.fromEntries((tasks.data ?? []).map(task => [task.id, task.title]));
  const taskBoard = project ? <TaskBoard projectId={project.id} /> : null;
  const taskSummary = project ? <ProjectTaskSummary projectId={project.id} onTemplates={() => setNotice("Task templates")} /> : null;
  const navigationType = useNavigationType();
  const created = (location.state as { createdProjectId?: string } | null)?.createdProjectId;
  // 기능 : 프로젝트 수정 성공은 이전 생성 알림을 대체하고 닫은 뒤에도 재생하지 않는다.
  function consumeCreationNotice() { if (created) setDismissed(created); }
  const accepted = (location.state as { invitationAccepted?: string } | null)?.invitationAccepted;
  return <section className="projects-page">{projectId && project && !query.isFetching && !query.isError && <ViewedObject kind="Project" id={project.id}/>}{query.isPending ? <p role="status" className="clients-read-state">Loading projects…</p> : query.isError ? <div className="clients-read-state" role="alert"><h1>Projects unavailable</h1><p>{query.error.message}</p><button onClick={() => void query.refetch()}>Retry projects</button></div> : projectId ? project ? access ? <CollaborationProject project={project} taskBoard={taskBoard} taskSummary={taskSummary} unbilled={projectDuration((project.recordedOverview?.unbilledSeconds ?? 0) + projectBillingSummary(project, "unbilled").seconds)} billed={projectDuration((project.recordedOverview?.billedSeconds ?? 0) + projectBillingSummary(project, "billed").seconds)} activity={<ProjectActivity project={project} />} timePanel={<ProjectTimePanel project={project} onUnavailable={setNotice} taskNames={taskNames} onTask={openTask} restricted />} /> : <ProjectDetail invoices={<ProjectInvoices projectId={project.id} />} documents={<><ProjectProposals projectId={project.id} /><ProjectContracts projectId={project.id} /></>} key={`${query.scope.actorId}:${query.scope.workspaceId}:${query.scope.revision}:${project.id}`} project={project} onUnavailable={setNotice} onUpdated={consumeCreationNotice} taskBoard={taskBoard} taskSummary={taskSummary} taskNames={taskNames} onTask={openTask} /> : <div className="clients-read-state"><h1>Project unavailable</h1><p>This project is missing or outside your assigned workspace scope.</p><Link to="/app/projects">Return to projects</Link></div> : access ? <CollaborationProjects key={location.key} projects={query.data} /> : <ProjectDirectory key={`${query.scope.actorId}:${query.scope.workspaceId}:${query.scope.revision}`} projects={query.data} onUnavailable={setNotice} />}
    {!access && <ProjectTools />}{project && <TaskTools />}{notice && <Dialog title={notice} onClose={() => setNotice("")}><p>This action is not available in this preview. Your project remains unchanged.</p><button onClick={() => setNotice("")}>Return to project</button></Dialog>}
    {created && query.data?.some(item => item.id === created) && (!projectId || projectId === created) && created !== dismissed && navigationType !== "POP" && <div className="client-notice" role="status">✓ Project created successfully<button aria-label="Dismiss project message" onClick={() => setDismissed(created)}>×</button></div>}
    {access && accepted === access.teamRowId && accepted !== dismissed && <div className="collaboration-notice" role="status">✓ Your password was set successfully. You are now signed in.<button aria-label="Dismiss invitation message" onClick={() => setDismissed(accepted)}>×</button></div>}
  </section>;
}
