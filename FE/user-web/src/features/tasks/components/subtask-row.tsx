import { useLocale } from "@/lib/i18n/use-locale";
import { useTaskComposition } from "../hooks/use-task-composition";
import { useEffect, useId, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import type { TeamRow } from "@/features/team";
import type { Subtask, SubtaskPatch } from "../model/task-types";
import { useTasks } from "../hooks/use-tasks";
import { useTaskMutation } from "../hooks/use-task-mutation";
import { TaskAssigneePicker } from "./task-assignee-picker";

// 기능 : 하위 제목·완료·담당자를 독립 patch로 저장하고 완료된 행의 편집도 유지한다.
export function SubtaskRow({ child, members, onUnavailable }: { child: Subtask; members: TeamRow[]; onUnavailable: () => void }) {
  const { t, locale } = useLocale();
  const query = useTasks(); const action = useTaskMutation(); const [title, setTitle] = useState(child.title); const dirty = useRef(false); const base = useRef(child.revision); const composition = useTaskComposition(action.entry.key, action.entry.isCurrent); const last = useRef<{ patch: SubtaskPatch; revision: number } | null>(null);
  const draft = useRef(child.title); const retryAttempt = last.current; const errorId = useId();
  // 기능 : 편집 중이 아닌 제목만 최신 저장값으로 동기화한다.
  useEffect(function followSaved() { if (!dirty.current) { draft.current = child.title; setTitle(child.title); base.current = child.revision; } }, [child.title, child.revision]);
  // 기능 : 최신 하위 항목을 접근 검증된 부모 원본에서 찾는다.
  function current() { if (!action.entry.isCurrent()) return; return query.store.current(query.scope, child.parentTaskId)?.subtasks.find(row => row.id === child.id); }
  // 기능 : 제목과 뒤따른 완료·배정 의도를 함께 저장하고 재시도는 실제 수락된 요청만 유지한다.
  async function save(input: SubtaskPatch, revision = dirty.current ? base.current : current()?.revision ?? child.revision) { if (!action.entry.isCurrent()) return; const patch = dirty.current ? { title: draft.current, ...input } : input; const result = await action.run(signal => { last.current = { patch, revision }; return query.store.editSubtask(query.scope, child.parentTaskId, child.id, revision, patch, signal); }); if (result) { last.current = null; if (patch.title !== undefined) { dirty.current = false; draft.current = result.title; setTitle(result.title); base.current = result.revision; } } }
  // 기능 : 제목 확정은 입력을 시작한 revision으로 저장하며 미변경 입력은 제출하지 않는다.
  function commitTitle() { if (!action.entry.isCurrent() || !dirty.current || composition.blocked()) return; void save({ title: draft.current }, base.current); }
  // 기능 : 미저장 제목/진행 변경을 취소하고 최신 저장값으로 명시적으로 돌아간다.
  function reload() { if (!action.entry.isCurrent()) return; action.cancel(); dirty.current = false; last.current = null; const saved = current(); if (saved) { draft.current = saved.title; setTitle(saved.title); base.current = saved.revision; } }
  // 기능 : 최신 편집 입력을 동기적으로 보관하고 이전 실패 snapshot의 재사용을 중단한다.
  function change(value: string) { if (!action.entry.isCurrent() || action.isPending()) return; dirty.current = true; last.current = null; draft.current = value; setTitle(value); }
  // 기능 : 현재 실패한 의도만 재시도하여 새 입력과 성공 이후 값을 덮지 않는다.
  function retry() { if (action.error && retryAttempt && retryAttempt === last.current) void save(retryAttempt.patch, retryAttempt.revision); }
  // 기능 : 이전 오류 화면의 취소가 새 편집이나 새 요청을 초기화하지 않게 한다.
  function reloadFailed() { if (retryAttempt && retryAttempt === last.current) reload(); }
  return <div data-subtask-id={child.id} className={`subtask-item${child.completed ? " is-complete" : ""}`}>
    <div className="subtask-row" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && !event.relatedTarget?.closest(".language-selector, .dialog__close")) commitTitle(); }}><input type="checkbox" aria-label={t({ key: "taskDetail.completeSubtask", values: { name: child.title } })} checked={child.completed} disabled={action.pending} onChange={event => void save({ completed: event.currentTarget.checked })} /><input className="subtask-title" aria-invalid={!!action.error && !title.trim() || undefined} aria-describedby={action.error ? errorId : undefined} aria-label={t({ key: "taskDetail.subtaskTitle", values: { name: child.title } })} value={title} maxLength={200} disabled={action.pending} onFocus={() => { if (!dirty.current) base.current = current()?.revision ?? child.revision; }} onChange={event => change(event.currentTarget.value)} onBlur={() => { composition.clear(); }} onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onKeyDown={event => { if (event.nativeEvent.isComposing || composition.blocked() || event.keyCode === 229) { if (["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } return; } if (event.key === "Enter") { event.preventDefault(); commitTitle(); } if (event.key === "Escape" && (dirty.current || action.pending || action.error)) { event.preventDefault(); event.stopPropagation(); reload(); } }} />
      <TaskAssigneePicker compact members={members} value={child.assigneeId} disabled={action.pending} label={t({ key: "taskDetail.subtaskAssignee", values: { name: child.title } })} onChange={assigneeId => void save({ assigneeId })} /><button type="button" className="subtask-delete" aria-label={t({ key: "taskDetail.deleteSubtask", values: { name: child.title } })} onClick={onUnavailable}><Trash2 size={18} /></button>
    </div>{action.pending && <p className="subtask-save-state" role="status">{t({ key: "taskDetail.subtaskSaving" })}</p>}{action.error && <div className="subtask-error" role="alert"><p id={errorId}>{locale === "en" ? action.error : t({ key: title.trim() ? "taskDetail.subtaskError" : "taskDetail.subtaskBlank" })}</p><button onClick={retry}>{t({ key: "taskDetail.retrySubtask" })}</button><button onClick={reloadFailed}>{t({ key: "taskDetail.reloadSubtask" })}</button></div>}
  </div>;
}
