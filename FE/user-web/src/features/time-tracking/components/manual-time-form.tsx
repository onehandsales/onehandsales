import { useEffect, useId, useRef } from "react";
import { Info } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { ProjectView } from "@/features/projects";
import type { TaskView, TaskStore } from "@/features/tasks";
import { useManualTime } from "../hooks/use-manual-time";
import type { ManualTimeDraft } from "../model/time-types";
import { TimePicker } from "./time-picker";
import { TimeDate } from "./time-date";
import { useTimeComposition } from "../hooks/use-time-composition";
// 기능 : 원본의 두 열 수동 시간 폼을 독립 초안·검증·취소·IME 저장 경계로 구성한다.
export function ManualTimeForm({ initial, scope, projects, tasks, taskStore, ownMemberId, owner, onClose, onSaved }: { initial: ManualTimeDraft; scope: PreviewScope; projects: ProjectView[]; tasks: TaskView[]; taskStore: TaskStore; ownMemberId: string; owner: boolean; onClose: () => void; onSaved: () => void }) {
  const form = useManualTime(scope, initial, onSaved); const { draft } = form; const composition = useTimeComposition(form.entry.key, form.isCurrent); const errorId = useId(); const focusOwner = useRef<Element | null>(null); const root = useRef<HTMLFormElement>(null); const errorRef = useRef<HTMLParagraphElement>(null);
  const handledError = useRef<string | null>(null);
  const members = taskStore.members(scope, draft.projectId).filter(member => owner || member.id === ownMemberId);
  const invalid = /Enter HR|at least one second/.test(form.error) ? "HR" : /Enter MIN/.test(form.error) ? "MIN" : /Enter SEC/.test(form.error) ? "SEC" : /hourly rate/.test(form.error) ? "Hourly Rate" : /date/i.test(form.error) ? "Time entry date" : /Select an available project/.test(form.error) ? "Project" : "";
  // 기능 : 현재 제출이 소유한 초점만 첫 오류 입력 또는 저장 실패 안내로 복구한다.
  useEffect(function focusError() { if (form.error && !form.pending && form.isCurrent() && handledError.current !== form.error) { handledError.current = form.error; if (document.activeElement !== focusOwner.current && document.activeElement !== document.body) return; const target = invalid ? root.current?.querySelector<HTMLElement>('[aria-label="' + invalid + '"]') : errorRef.current; target?.focus(); } }, [form, invalid]);
  // 기능 : 저장 요청을 즉시 취소하고 입력 이력에서 복귀한다.
  function close() { if (form.cancel()) onClose(); }
  return <Dialog title="Add Time Entry" className="manual-time-dialog" onClose={close}><form ref={root} aria-describedby={form.error ? errorId : undefined} onSubmit={event => { event.preventDefault(); if (!composition.blocked() && form.isCurrent() && !form.isPending()) { handledError.current = null; focusOwner.current = document.activeElement; void form.save(); } }} onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear} onKeyDownCapture={event => { if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }}>
    <fieldset disabled={form.pending} className="manual-time-fields">
      <TimePicker label="Project" errorId={invalid === "Project" ? errorId : undefined} placeholder="Select a project" value={draft.projectId} options={projects.map(project => ({ id: project.id, label: project.name, detail: project.clientName }))} onChange={projectId => { form.change({ projectId, taskId: "", memberId: ownMemberId, rate: "" }); }} />
      <div className="manual-time-columns"><TimePicker clearable label="Task" placeholder="Select a task" value={draft.taskId} options={[{ id: "", label: "No task" }, ...tasks.filter(task => task.projectId === draft.projectId).map(task => ({ id: task.id, label: task.title, detail: task.status + (task.dueDate ? " · " + task.dueDate : "") }))]} onChange={taskId => form.change({ taskId })} /><TimePicker label="Project Member" placeholder="Select a member" value={draft.memberId} options={members.map(member => ({ id: member.id, label: member.name }))} onChange={memberId => form.change({ memberId })} /></div>
      <div className="manual-time-columns manual-time-values"><div><label>Hourly Rate <Info size={12} aria-label="Hourly rate is optional" /><input aria-label="Hourly Rate" aria-invalid={invalid === "Hourly Rate" || undefined} aria-describedby={invalid === "Hourly Rate" ? errorId : undefined} inputMode="decimal" placeholder="100.0" value={draft.rate} onChange={event => form.change({ rate: event.target.value })} /></label><label>Notes<textarea aria-label="Notes" placeholder="What are you working on?" maxLength={4000} value={draft.note} onChange={event => form.change({ note: event.target.value })} /></label></div><div><strong>Time &amp; Date</strong><div className="manual-duration">{([['hours', 'HR'], ['minutes', 'MIN'], ['seconds', 'SEC']] as const).map(([key, label]) => <label key={key}>{label}<input aria-label={label} aria-invalid={invalid === label || undefined} aria-describedby={invalid === label ? errorId : undefined} inputMode="numeric" placeholder="00" maxLength={4} value={draft[key]} onChange={event => form.change({ [key]: event.target.value })} /></label>)}</div><TimeDate errorId={invalid === "Time entry date" ? errorId : undefined} hideLabel value={draft.day} onChange={day => form.change({ day })} label="Time entry date" /></div></div>
      <label className="manual-log"><input type="checkbox" checked={draft.withoutTimer} onChange={event => form.change({ withoutTimer: event.target.checked })} />Log these hours without starting a timer</label>
      {!draft.withoutTimer && <p>Starting a timer from this form is not available. Your inputs are preserved.</p>}
    </fieldset>{form.error && <p ref={errorRef} id={errorId} className="manual-time-error" role="alert" tabIndex={-1}>{form.error}</p>}
    <footer><button type="button" className="manual-cancel" onClick={close}>Cancel</button><button type="submit" className="client-primary" disabled={form.pending}>{form.pending ? "Adding…" : "Add Hours"}</button></footer>
  </form></Dialog>;
}
