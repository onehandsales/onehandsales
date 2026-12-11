import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
import { useLocale } from "@/lib/i18n/use-locale";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { useTasks } from "../hooks/use-tasks";
import { taskSummary } from "../model/task-values";
import { TaskLink } from "./task-link";
import { TaskTemplateLink } from "./task-template-link";
import { useTaskEntry } from "../hooks/use-task-entry";
const bucketLabels = {
  Upcoming: "projectDetail.taskUpcoming", "Due Today": "projectDetail.taskToday",
  Overdue: "projectDetail.taskOverdue", Completed: "projectDetail.taskCompleted",
} as const satisfies Record<keyof ReturnType<typeof taskSummary>, string>;
// 기능 : 프로젝트 개요의 집계와 생성 진입을 같은 작업 ID 원본에 연결한다.
export function ProjectTaskSummary({ projectId }: { projectId: string }) { const query = useTasks(); const [params] = useSearchParams(); const location = useLocation(), navigate = useNavigate(), entry = useTaskEntry(); const tasks = query.data?.filter(task => task.projectId === projectId) ?? [];
  const { t, locale } = useLocale();
  const { state } = usePreviewEnvironment();
  const canApplyTemplate = !invitationAccess(state);
  const summary = taskSummary(tasks);
  const buckets = Object.keys(bucketLabels) as (keyof typeof bucketLabels)[];
  // 기능 : 선택한 집계의 프로젝트 작업 보드로 실제 URL 이력을 남긴다.
  function openBucket(bucket: string) { if (!entry.isCurrent() || query.isFetching || query.isError || query.store.getSnapshot() !== query.state) return; const next = new URLSearchParams(params); next.set("tab", "Tasks"); next.set("taskBucket", bucket); next.delete("taskQ"); next.delete("taskStage"); next.delete("taskProjectFilter"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, preventScrollReset: true }); }
  return <section className="project-task-summary">
    <div className="client-panel-title">
      <h2>{t({ key: "page.tasks" })}</h2>
      <TaskLink projectId={projectId} className="client-round" label={t({ key: "projectDetail.addTask" })}><Plus aria-hidden="true" /></TaskLink>
    </div>
    {query.isPending ? <p role="status">{t({ key: "projectDetail.loadTasks" })}</p> : query.isError ? <div role="alert">
      <p>{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}</p>
      <button onClick={() => void query.refetch()}>{t({ key: "projectDetail.retryTasks" })}</button>
    </div> : tasks.length ? <>
      <div className="task-summary-counts">{buckets.map(bucket => <button key={bucket} disabled={query.isFetching} onClick={() => openBucket(bucket)}>
        <span>{t({ key: bucketLabels[bucket] })}</span>
        <strong>{summary[bucket] === 1 ? t({ key: "projectDetail.singleTask" }) : t({ key: "projectDetail.taskCount", values: { count: summary[bucket] } })}</strong>
      </button>)}</div>
      {canApplyTemplate && <TaskTemplateLink projectId={projectId}>{t({ key: "projectDetail.applyTemplate" })}</TaskTemplateLink>}
    </> : <div className="project-empty">
      <p>{t({ key: "projectDetail.emptyTasks" })}</p>
      <div className="project-task-start">
        <TaskLink projectId={projectId}>{t({ key: "projectDetail.newTask" })}</TaskLink>
        {canApplyTemplate && <TaskTemplateLink projectId={projectId}>{t({ key: "projectDetail.taskFromTemplate" })}</TaskTemplateLink>}
      </div>
    </div>}
  </section>;
}
