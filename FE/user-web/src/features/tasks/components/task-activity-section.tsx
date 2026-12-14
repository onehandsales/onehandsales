import { MoreHorizontal } from "lucide-react";
import { usePreviewEnvironment } from "@/features/preview";
import { formatInstant } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { taskStatusLabel } from "../model/task-status-labels";
import { taskInitials } from "../model/task-values";
import type { Task, TaskActivity } from "../model/task-types";
import { TaskCommentForm } from "./task-comment-form";

// 기능 : 사용자 댓글과 저장 당시의 상태 이름·담당자 원문을 각 활동의 번역된 문장에 표시한다.
function ActivityRow({ event, onUnavailable }: { event: TaskActivity; onUnavailable: () => void }) {
  const { locale, t } = useLocale();
  let text;
  if (event.kind === "comment") text = event.body;
  else if (event.kind === "status") {
    const label = taskStatusLabel(locale, { id: event.status, name: event.statusName });
    const status = locale === "en" && event.status === event.statusName ? label.toLowerCase() : label;
    text = t({ key: "taskDetail.marked", values: { status } });
  } else text = event.assigneeName ? t({ key: "taskDetail.assigned", values: { name: event.assigneeName } }) : t({ key: "taskDetail.removedAssignee" });
  const timeLabel = event.at === "2024-02-07T12:00:00Z" ? t({ key: "taskDetail.justNow" })
    : formatInstant(locale, new Date(event.at), "UTC", { hour: "numeric", minute: "2-digit" }) + " UTC";
  return <div className={`task-event${event.kind === "comment" ? " is-comment" : ""}`} data-activity-id={event.id} data-activity-kind={event.kind}>
    <span className="task-avatar" aria-hidden="true">{taskInitials(event.actorName)}</span>
    <div><strong>{event.actorName}</strong><time dateTime={event.at} title={event.at}>{timeLabel}</time><p>{text}</p></div>
    {event.kind === "comment" && <button type="button" className="task-comment-actions" aria-label={t({ key: "taskDetail.commentActionsBy", values: { name: event.actorName } })} onClick={onUnavailable}><MoreHorizontal size={20} aria-hidden="true" /></button>}
  </div>;
}

// 기능 : 같은 할 일의 댓글을 작성하는 영역과 시간순 활동을 연결한다.
export function TaskActivitySection({ task, onUnavailable }: { task: Task | null; onUnavailable: () => void }) {
  const { state } = usePreviewEnvironment();
  const { t } = useLocale();
  const automatic = (task?.activities ?? []).filter(event => event.kind !== "comment").reverse();
  const comments = (task?.activities ?? []).filter(event => event.kind === "comment");
  return <section className="task-activity">
    <h3>{t({ key: "taskDetail.activity" })}</h3>
    {task ? <TaskCommentForm key={task.id} taskId={task.id} actorName={state.session?.name ?? t({ key: "taskDetail.member" })} />
      : <p className="task-muted">{t({ key: "taskDetail.saveBeforeComment" })}</p>}
    <div aria-live="polite" aria-relevant="additions">{[...automatic, ...comments].map(event => <ActivityRow key={event.id} event={event} onUnavailable={onUnavailable} />)}</div>
  </section>;
}
