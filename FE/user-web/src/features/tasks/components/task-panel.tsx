import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/i18n/formatters";
import type { FocusEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { LocalImageCard } from "@/components/ui/local-image-card";
import type { ProjectView } from "@/features/projects";
import { TaskTimer,TimeEntryLink } from "@/features/time-tracking";
import { CalendarDays,Clock3,Folder,MoreHorizontal,Repeat2,UserRound } from "lucide-react";
import { useEffect,useId,useRef,useState } from "react";
import { useTaskEditor } from "../hooks/use-task-editor";
import { useTasks } from "../hooks/use-tasks";
import type { Task,TaskDraft } from "../model/task-types";
import { TaskActions } from "./task-actions";
import { TaskActivitySection } from "./task-activity-section";
import { TaskAssigneePicker } from "./task-assignee-picker";
import { TaskNotice } from "./task-notice";
import { TaskStatusPicker } from "./task-status-picker";
import { TaskSubtasks } from "./task-subtasks";
import { TaskTimeRecords,TaskTimeToggle } from "./task-time-details";
// 기능 : 원본 오른쪽 작업 패널에 필드별 목 저장과 미수록 기능의 명시적 복귀 경계를 조합한다.
export function TaskPanel({ initial, existing, fixedProject, projects, onCreated, onClose }: { initial: TaskDraft; existing: Task | null; fixedProject: boolean; projects: ProjectView[]; onCreated: (task: Task) => void; onClose: () => void }) {
  const { t, locale } = useLocale();
  const editor = useTaskEditor(initial, existing, onCreated); const query = useTasks(); const [notice, setNotice] = useState<"taskWork.moreActions" | "taskWork.repeat" | "taskDetail.fileNotice" | "taskDetail.deleteNotice" | "taskDetail.commentActions" | null>(null); const project = projects.find(item => item.id === editor.draft.projectId); const members = project ? query.store.members(query.scope, project.id) : []; const saved = existing; const [timeExpanded, setTimeExpanded] = useState(false); const timeEntries = existing ? project?.timeEntries.filter(entry => entry.taskId === existing.id) ?? [] : [];
  const panel = useRef<HTMLDivElement>(null);
  // 기능 : 첫 시간 저장 뒤 타이머를 대신한 기록 제어를 현재 패널 안에서 찾는다.
  function timeFocusFallback() { return panel.current?.querySelector<HTMLElement>(".task-time-toggle") ?? null; }
  const timeOpening = useRef<AbortController | null>(null); const renderedTimeOpening = timeOpening.current;
  // 기능 : 시간 영역을 접는 순간 이전 실행 제어와 완료 요청을 중단하되 실행 원본은 유지한다.
  function toggleTime() { if (!editor.entry.isCurrent()) return; if (timeOpening.current) { timeOpening.current.abort(); timeOpening.current = null; setTimeExpanded(false); } else { timeOpening.current = new AbortController(); setTimeExpanded(true); } }
  // 기능 : 작업 방문 종료와 StrictMode 정리에서 시간 영역의 제어만 폐기한다.
  useEffect(function timeLifetime() { timeOpening.current?.abort(); timeOpening.current = null; setTimeExpanded(false); return () => { timeOpening.current?.abort(); timeOpening.current = null; }; }, [editor.entry.key]);
  // 기능 : 현재 펼침 의도와 작업 방문이 모두 유효한 제어만 허용한다.
  function isTimeCurrent() { return editor.entry.isCurrent() && !!renderedTimeOpening && timeOpening.current === renderedTimeOpening && !renderedTimeOpening.signal.aborted; }
  // 기능 : 작업과 시간 영역 중 하나가 닫혀도 진행 중 완료 요청을 취소한다.
  function timeSignal() { return AbortSignal.any([editor.entry.signal(), renderedTimeOpening?.signal ?? AbortSignal.abort()]); }
  const timeBoundary = { isCurrent: isTimeCurrent, signal: timeSignal };
  const titleRef = useRef<HTMLInputElement>(null); const projectRef = useRef<HTMLSelectElement>(null); const errorId = useId();
  const invalidTitle = !!editor.error && !editor.draft.title.trim(); const invalidProject = !!editor.error && !editor.draft.projectId;
  // 기능 : 제출 후 다른 제어로 옮긴 초점을 보존하며 검증 오류의 첫 필드로 복구한다.
  useEffect(function focusInvalidField() { if (!editor.entry.isCurrent() || document.activeElement !== document.body && document.activeElement !== editor.errorFocus) return; if (invalidTitle) titleRef.current?.focus(); else if (invalidProject) projectRef.current?.focus(); }, [editor.error, editor.errorFocus, editor.entry, invalidTitle, invalidProject]);
  // 기능 : 선택 필드는 해당 선택을 포함한 초안을 명시한 목 저장 경계에서 확정한다.
  function select<K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) { void editor.commit(editor.change(key, value)); }
  // 기능 : 패널 닫기는 저장되지 않은 입력과 늦은 요청만 폐기한다.
  function close() { if (!editor.entry.isCurrent()) return; editor.cancel(); onClose(); }
  // 기능 : 기존 할 일만 필드 이탈로 저장하고 언어 선택·닫기에서 초안을 확정하지 않는다.
  function commitField(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (!existing || event.relatedTarget?.closest(".language-selector, .dialog__close")) return;
    void editor.commit();
  }
  return <Dialog className={`task-dialog${existing ? " task-detail-dialog" : " task-create-dialog"}`}
    title={t({ key: existing ? "taskWork.details" : "taskWork.new" })} onClose={close}
    footer={!existing && <div className="task-create-actions">
      <Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button>
      <Button pending={editor.pending} pendingLabel={{ key: "taskWork.saving" }} onClick={() => void editor.commit(undefined, true)}>{t({ key: "taskWork.saveNew" })}</Button>
    </div>}><div ref={panel} className="task-panel" onBlurCapture={() => { editor.composition.clear(); }} onKeyDownCapture={event => { if ((editor.composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }} onCompositionStart={() => { editor.composition.start(); }} onCompositionEnd={() => { editor.composition.end(); }}><header className="task-panel-title"><input ref={titleRef} aria-invalid={invalidTitle || undefined} aria-describedby={invalidTitle ? errorId : undefined} aria-label={t({ key: "taskWork.title" })} placeholder={t({ key: "taskWork.titleHint" })} maxLength={200} value={editor.draft.title} disabled={editor.pending} onChange={event => editor.change("title", event.currentTarget.value)} onBlur={commitField} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); if (!event.nativeEvent.isComposing && !editor.composition.blocked() && event.keyCode !== 229) void editor.commit(undefined, true); } }} />{saved ? <TaskActions task={saved} /> : <button type="button" aria-label={t({ key: "taskAction.actions" })} onClick={() => editor.entry.isCurrent() && setNotice("taskWork.moreActions")}><MoreHorizontal size={20} /></button>}</header><div className="task-properties"><div><TaskStatusPicker items={query.store.statuses(query.scope).items} value={editor.draft.status} disabled={editor.pending} onChange={value => select("status", value)} /><div className="task-property"><Folder size={19} />{existing || fixedProject ? <span>{project?.name ?? t({ key: "projectDetail.missingTitle" })}</span> : <select ref={projectRef} aria-invalid={invalidProject || undefined} aria-describedby={invalidProject ? errorId : undefined} aria-label={t({ key: "taskWork.project" })} value={editor.draft.projectId} disabled={editor.pending} onChange={event => select("projectId", event.currentTarget.value)}><option value="">{t({ key: "taskWork.pickProject" })}</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}</div><div className="task-property">{!editor.draft.assigneeId && <UserRound size={19} />}<TaskAssigneePicker members={members} value={editor.draft.assigneeId} disabled={editor.pending || !project} onChange={value => select("assigneeId", value)} /></div></div><div><div className="task-property task-due"><CalendarDays size={19} /><span className={editor.draft.dueDate ? "" : "task-muted"}>{editor.draft.dueDate ? formatDateOnly(locale, editor.draft.dueDate, { month: "short", day: "2-digit", year: "numeric" }) : t({ key: "taskWork.noDue" })}</span><input type="date" aria-label={t({ key: "taskWork.due" })} min="1900-01-01" max="9999-12-31" value={editor.draft.dueDate} disabled={editor.pending} onChange={event => select("dueDate", event.currentTarget.value)} onClick={event => { if (typeof event.currentTarget.showPicker === "function") event.currentTarget.showPicker(); }} />{editor.draft.dueDate && <button type="button" aria-label={t({ key: "taskWork.clearDue" })} disabled={editor.pending} onClick={() => select("dueDate", "")}>×</button>}</div><button className="task-property task-muted" type="button" onClick={() => editor.entry.isCurrent() && setNotice("taskWork.repeat")}><Repeat2 size={19} aria-hidden="true" />{t({ key: "taskWork.noRepeat" })}</button>{existing ? <TaskTimer taskId={existing.id} allowStart={!timeEntries.length || timeExpanded} keepChildren={!!timeEntries.length}
      boundary={timeExpanded ? timeBoundary : editor.entry} focusFallback={timeFocusFallback}>
      {timeEntries.length ? <TaskTimeToggle entries={timeEntries} expanded={timeExpanded} onToggle={toggleTime} /> :
        <TimeEntryLink projectId={existing.projectId} taskId={existing.id} className="task-property task-muted" label={t({ key: "projectDetail.addTime" })}>
          <Clock3 size={19} aria-hidden="true" />{t({ key: "taskDetail.noTime" })}
        </TimeEntryLink>}
    </TaskTimer> : <TaskTimeToggle entries={timeEntries} expanded={timeExpanded} onToggle={toggleTime} />}</div></div>{timeExpanded && <><TaskTimeRecords entries={timeEntries} members={members} />{existing && <TimeEntryLink projectId={existing.projectId} taskId={existing.id} className="task-add" label={t({ key: "projectDetail.addTime" })}>＋ {t({ key: "taskDetail.addTimeEntry" })}</TimeEntryLink>}</>}{editor.pending && <p className="task-save-state" role="status">{t({ key: "taskWork.saving" })}</p>}{editor.error && <div className="task-save-error" role="alert"><p id={errorId}>{invalidTitle ? t({ key: "taskWork.titleError" }) : invalidProject ? t({ key: "taskWork.projectError" }) : locale === "en" ? editor.error : t({ key: "taskWork.saveError" })}</p><button type="button" onClick={editor.retry}>{t({ key: "taskWork.retrySave" })}</button>{existing && <button type="button" onClick={editor.reload}>{t({ key: "projectDetail.reload" })}</button>}<button type="button" onClick={() => { if (editor.hasCurrentFailure()) close(); }}>{t({ key: "taskWork.discard" })}</button></div>}<section className="task-description"><textarea aria-label={t({ key: "taskWork.description" })} placeholder={t({ key: "taskWork.descriptionHint" })} maxLength={4000} value={editor.draft.description} disabled={editor.pending} onChange={event => editor.change("description", event.currentTarget.value)} onBlur={commitField} /></section><TaskSubtasks task={saved} members={members} onUnavailable={() => editor.entry.isCurrent() && setNotice("taskDetail.deleteNotice")} /><section className="task-files"><h3>{t({ key: "taskDetail.files" })}</h3><div className="template-file-list">{saved?.files?.map(file => <LocalImageCard key={`${editor.entry.key}:${file.id}`} entry={file} isCurrent={editor.entry.isCurrent} />)}</div><button className="task-add" type="button" onClick={() => editor.entry.isCurrent() && setNotice("taskDetail.fileNotice")}>＋ {t({ key: "taskDetail.addFile" })}</button></section><TaskActivitySection task={saved} onUnavailable={() => editor.entry.isCurrent() && setNotice("taskDetail.commentActions")} /></div>{notice && <TaskNotice title={t({ key: notice })} label={t({ key: "taskAction.return" })} onClose={() => setNotice(null)}><p>{t({ key: "taskWork.unavailableAction" })}</p></TaskNotice>}</Dialog>;
}
