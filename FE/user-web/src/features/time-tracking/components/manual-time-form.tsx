import { useEffect, useRef } from "react";
import { Info } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { ProjectView } from "@/features/projects";
import type { TaskView, TaskStore } from "@/features/tasks";
import { useManualTime } from "../hooks/use-manual-time";
import type { ManualTimeDraft } from "../model/time-types";
import { TimePicker } from "./time-picker";
import { TimeDate } from "./time-date";
// 기능 : 원본의 두 열 수동 시간 폼을 독립 초안·검증·취소·IME 저장 경계로 구성한다.
export function ManualTimeForm({ initial, scope, projects, tasks, taskStore, ownMemberId, owner, onClose, onSaved }: { initial: ManualTimeDraft; scope: PreviewScope; projects: ProjectView[]; tasks: TaskView[]; taskStore: TaskStore; ownMemberId: string; owner: boolean; onClose: () => void; onSaved: () => void }) {
  const form = useManualTime(scope, initial, onSaved); const { draft } = form; const composing = useRef(false); const errorRef = useRef<HTMLParagraphElement>(null);
  const members = taskStore.members(scope, draft.projectId).filter(member => owner || member.id === ownMemberId);
  // 기능 : 검증·저장 실패 후 오류 안내로 초점을 옮겨 수정과 재시도를 가능하게 한다.
  useEffect(function focusError() { if (form.error && !form.pending) errorRef.current?.focus(); }, [form.error, form.pending]);
  // 기능 : 저장 요청을 즉시 취소하고 입력 이력에서 복귀한다.
  function close() { form.cancel(); onClose(); }
  return <Dialog title="Add Time Entry" className="manual-time-dialog" onClose={close}><form onSubmit={event => { event.preventDefault(); if (!composing.current) void form.save(); }} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onBlur={() => { composing.current = false; }} onKeyDownCapture={event => { if ((composing.current || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }}>
    <fieldset disabled={form.pending} className="manual-time-fields">
      <TimePicker label="Project" placeholder="Select a project" value={draft.projectId} options={projects.map(project => ({ id: project.id, label: project.name, detail: project.clientName }))} onChange={projectId => { const project = projects.find(row => row.id === projectId); form.setDraft({ ...draft, projectId, taskId: "", memberId: ownMemberId, rate: project ? String(project.settings.rateMinor / 100) : "" }); }} />
      <div className="manual-time-columns"><TimePicker label="Task" placeholder="Select a task" value={draft.taskId} options={[{ id: "", label: "No task" }, ...tasks.filter(task => task.projectId === draft.projectId).map(task => ({ id: task.id, label: task.title, detail: task.status + (task.dueDate ? " · " + task.dueDate : "") }))]} onChange={taskId => form.setDraft({ ...draft, taskId })} /><TimePicker label="Project Member" placeholder="Select a member" value={draft.memberId} options={members.map(member => ({ id: member.id, label: member.name }))} onChange={memberId => form.setDraft({ ...draft, memberId })} /></div>
      <div className="manual-time-columns manual-time-values"><div><label>Hourly Rate <Info size={12} aria-label="Hourly rate is optional" /><input aria-label="Hourly Rate" inputMode="decimal" placeholder="100.0" value={draft.rate} onChange={event => form.setDraft({ ...draft, rate: event.target.value })} /></label><label>Notes<textarea aria-label="Notes" placeholder="What are you working on?" maxLength={4000} value={draft.note} onChange={event => form.setDraft({ ...draft, note: event.target.value })} /></label></div><div><strong>Time &amp; Date</strong><div className="manual-duration">{([['hours', 'HR'], ['minutes', 'MIN'], ['seconds', 'SEC']] as const).map(([key, label]) => <label key={key}>{label}<input aria-label={label} inputMode="numeric" placeholder="00" maxLength={4} value={draft[key]} onChange={event => form.setDraft({ ...draft, [key]: event.target.value })} /></label>)}</div><TimeDate value={draft.day} onChange={day => form.setDraft({ ...draft, day })} label="Time entry date" /></div></div>
      <label className="manual-log"><input type="checkbox" checked={draft.withoutTimer} onChange={event => form.setDraft({ ...draft, withoutTimer: event.target.checked })} />Log these hours without starting a timer</label>
      {!draft.withoutTimer && <p>Starting a timer from this form is not available. Your inputs are preserved.</p>}
    </fieldset>{form.error && <p ref={errorRef} className="manual-time-error" role="alert" tabIndex={-1}>{form.error}</p>}
    <footer><button type="button" className="manual-cancel" onClick={close}>Cancel</button><button type="submit" className="client-primary" disabled={form.pending}>{form.pending ? "Adding…" : "Add Hours"}</button></footer>
  </form></Dialog>;
}
