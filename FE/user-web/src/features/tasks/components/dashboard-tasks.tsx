import { PreviewError } from "@/features/preview";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/tasks.css";
import { useQueryClient } from "@tanstack/react-query";
import { useTaskEntry } from "../hooks/use-task-entry";
import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useTasks } from "../hooks/use-tasks";
import { useTaskMutation } from "../hooks/use-task-mutation";
import { taskInitials, taskReferenceDay } from "../model/task-values";
import type { TaskView } from "../model/task-types";
import { TaskLink } from "./task-link";
import { TaskActions } from "./task-actions";

// 기능 : 같은 작업 ID의 완료만 변경하고 완료된 행과 관련 시간·하위 작업을 유지한다.
function DashboardTaskRow({ task }: { task: TaskView }) {
  const { t, locale } = useLocale();
  const query = useTasks(); const mutation = useTaskMutation(); const completed = task.status === "Done";
  const last = useRef<object | null>(null); const failure = last.current;
  // 기능 : 클릭 당시 완료 의도를 저장하고 충돌·실패 시 현재 행에서 다시 시도하게 한다.
  async function toggle() {
    if (!mutation.entry.isCurrent() || query.isFetching || query.error || query.store.getSnapshot().version !== query.state.version || query.store.current(query.scope, task.id)?.revision !== task.revision) return;
    const result = await mutation.run(signal => { last.current = {}; return query.store.complete(query.scope, task.id, task.revision, !completed, signal); });
    if (result) last.current = null;
  }
  // 기능 : 성공 뒤 남은 이전 재시도는 현재 완료 상태를 다시 변경하지 않는다.
  function retry() { if (mutation.error && failure && last.current === failure) void toggle(); }
  return <div className={`dashboard-task-row${completed ? " is-complete" : ""}`} data-dashboard-task-id={task.id}>
    <input type="checkbox" aria-label={t({ key: "dash.completeTask", values: { title: task.title } })} checked={completed} disabled={mutation.pending || query.isFetching} onChange={toggle} />
    <div><strong>{task.title}</strong><small>{!task.dueDate ? t({ key: "dash.noDue" }) : task.dueDate === taskReferenceDay ? t({ key: "dash.dueToday" }) : task.dueDate === "2024-02-06" ? t({ key: "dash.dueYesterday" }) : formatDateOnly(locale, task.dueDate, { month: "short", day: "2-digit" })}</small>{mutation.error && <div role="alert">{t({ key: "dash.saveError" })}<button type="button" onClick={retry}>{t({ key: "dash.retryCompletion" })}</button></div>}</div>
    <span className="dashboard-task-open">{task.assigneeName && <span className="task-avatar" title={task.assigneeName}>{taskInitials(task.assigneeName)}</span>}<TaskLink id={task.id} label={t({ key: "dash.openTask", values: { title: task.title } })}><ArrowRight size={16} /></TaskLink></span>
    <TaskActions task={task} label={t({ key: "dash.taskActions", values: { title: task.title } })} />
  </div>;
}
// 기능 : 공유 작업 ID를 기한순으로 표시하며 기존 완료 행 유지 정책과 접근 범위를 보존한다.
export function DashboardTasks() {
  const { t } = useLocale();
  const query = useTasks(); const location = useLocation(); const entry = useTaskEntry(), client = useQueryClient(), host = useRef<HTMLDivElement>(null);
  // 기능 : 실패한 현재 작업 조회만 다시 읽고 복구 뒤 이전 Retry를 차단한다.
  function retry() { const current = client.getQueryState(query.queryKey); if (!entry.isCurrent() || query.store.getSnapshot().version !== query.state.version || !query.error || current?.error !== query.error || current.fetchStatus !== "idle") return; if (host.current?.contains(document.activeElement)) host.current.focus(); void query.refetch(); }
  const content = query.isPending ? <p role="status">{t({ key: "dash.loadingTasks" })}</p> : query.isError ? <div role="alert"><p>{t({ key: query.error instanceof PreviewError && query.error.kind === "denied" ? "dash.denied" : "dash.loadError", values: { sources: t({ key: "nav.tasks" }) } })}</p><button type="button" onClick={retry}>{t({ key: "dash.retryTasks" })}</button></div> : !query.data?.length ? <div className="setup-empty tasks"><p>{t({ key: "dash.noTasks" })}</p></div> : <div className="dashboard-task-list">{[...query.data].sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999") || a.id.localeCompare(b.id)).map(task => <DashboardTaskRow key={`${location.key}:${task.id}`} task={task} />)}</div>;
  return <div ref={host} tabIndex={-1} aria-label={t({ key: "dash.taskResults" })}>{content}</div>;
}
