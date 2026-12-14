import { useLocale } from "@/lib/i18n/use-locale";
import { useState, type MouseEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useTaskStore } from "../data/task-context";
import { useTaskEntry } from "../hooks/use-task-entry";
// 기능 : 실제 적용된 작업 개수를 알리고 같은 프로젝트의 작업 보드로 연결한다.
export function TaskBatchFeedback() {
  const { t } = useLocale();
  const { state, store } = useTaskStore();
  const entry = useTaskEntry();
  const [dismissed, setDismissed] = useState<number>();
  const result = state.application;

  // 기능 : 현재 저장 결과의 안내만 이동·닫기에 사용하고 이전 결과는 거부한다.
  function isCurrent() { return entry.isCurrent() && store.getSnapshot().application === result; }
  if (!result || dismissed === result.sequence) return null;

  // 기능 : 저장 결과가 현재 문맥에 속할 때만 프로젝트 보드로 이동한다.
  function openProject(event: MouseEvent<HTMLAnchorElement>) {
    if (!isCurrent()) event.preventDefault();
  }

  // 기능 : 닫기 버튼이 소유하던 초점을 현재 작업공간의 본문으로 돌린다.
  function dismiss(event: MouseEvent<HTMLButtonElement>) {
    if (!result || !isCurrent()) return;
    setDismissed(result.sequence);
    if (document.activeElement === event.currentTarget) {
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
  }

  return <div className="task-feedback task-batch-feedback">
    <CheckCircle2 size={17} color="var(--color-success)" aria-hidden="true" />
    <span>
      <span role="status">{t({ key: "taskTemplate.appliedCount", values: { count: result.ids.length } })}</span>
      <Link onClick={openProject} to={`/app/projects/${encodeURIComponent(result.projectId)}?tab=Tasks`}>
        {t({ key: "taskTemplate.openAppliedProject" })}
      </Link>
    </span>
    <button type="button" aria-label={t({ key: "taskTemplate.dismiss" })} onClick={dismiss}>×</button>
  </div>;
}
