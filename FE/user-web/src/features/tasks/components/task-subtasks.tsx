import { useLocale } from "@/lib/i18n/use-locale";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { TeamRow } from "@/features/team";
import type { Task } from "../model/task-types";
import { SubtaskCreate } from "./subtask-create";
import { SubtaskRow } from "./subtask-row";
import { useTaskEntry } from "../hooks/use-task-entry";

// 기능 : 저장된 부모에만 하위 목록/새 입력을 연결하고 패널 안에서 초점을 복원한다.
export function TaskSubtasks({ task, members, onUnavailable }: { task: Task | null; members: TeamRow[]; onUnavailable: () => void }) {
  const { t } = useLocale();
  const [adding, setAdding] = useState(false); const trigger = useRef<HTMLButtonElement>(null); const returnFocus = useRef(false);
  const entry = useTaskEntry(); const root = useRef<HTMLElement>(null);
  // 기능 : 입력행이 실제로 사라진 렌더 이후 살아 있는 추가 버튼으로 초점을 돌린다.
  useEffect(function restoreInputFocus() { if (!adding && returnFocus.current && trigger.current) { returnFocus.current = false; if (entry.isCurrent() && (document.activeElement === document.body || root.current?.contains(document.activeElement))) trigger.current.focus(); } }, [adding, entry]);
  // 기능 : 입력행 종료 뒤 새 항목 추가 버튼으로 돌아간다.
  function closeInput() { if (!entry.isCurrent()) return; returnFocus.current = document.activeElement === document.body || !!root.current?.querySelector('.subtask-create')?.contains(document.activeElement); setAdding(false); }
  return <section ref={root} className="task-subtasks"><h3>{t({ key: "taskDetail.subtasks" })}</h3>{task?.subtasks.map(child => <SubtaskRow key={child.id} child={child} members={members} onUnavailable={onUnavailable} />)}{adding && task ? <SubtaskCreate taskId={task.id} onClose={closeInput} /> : <button ref={trigger} className="task-add" type="button" disabled={!task} onClick={() => entry.isCurrent() && setAdding(true)}><Plus size={16} aria-hidden="true" />{t({ key: "taskDetail.addSubtask" })}</button>}{!task && <p className="subtask-help">{t({ key: "taskDetail.saveBeforeSubtask" })}</p>}</section>;
}
