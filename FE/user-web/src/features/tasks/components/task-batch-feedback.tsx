import { useLocale } from "@/lib/i18n/use-locale";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useTaskStore } from "../data/task-context";
import { useTaskEntry } from "../hooks/use-task-entry";
// 기능 : 실제 적용된 작업 개수와 프로젝트 보드로 연결하며 이전 문맥의 결과를 지운다.
export function TaskBatchFeedback() {
  const { t } = useLocale();
  const { state, store } = useTaskStore();
  const entry = useTaskEntry();
  const [dismissed, setDismissed] = useState<number>();
  const result = state.application;

  // 기능 : 현재 저장 결과의 안내만 이동·닫기에 사용하고 이전 결과는 거부한다.
  function isCurrent() { return entry.isCurrent() && store.getSnapshot().application === result; }
  if (!result || dismissed === result.sequence) return null;

  return <div className="task-feedback task-batch-feedback" role="status">
    <CheckCircle2 size={17} fill="#55aa2d" stroke="white" aria-hidden="true" />
    <span>
      <Link aria-label={t({ key: "taskTemplate.openAppliedProject" })} onClick={event => { if (!isCurrent()) event.preventDefault(); }}
        to={`/app/projects/${encodeURIComponent(result.projectId)}?tab=Tasks`}>{t({ key: "taskTemplate.applied" })}</Link>
      <span className="sr-only"> {t({ key: "taskTemplate.appliedCount", values: { count: result.ids.length } })}</span>
    </span>
    <button type="button" aria-label={t({ key: "taskTemplate.dismiss" })} onClick={() => { if (isCurrent()) setDismissed(result.sequence); }}>×</button>
  </div>;
}
