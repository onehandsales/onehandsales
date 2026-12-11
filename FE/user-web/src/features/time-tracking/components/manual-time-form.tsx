import { useLocale } from "@/lib/i18n/use-locale";
import { taskStatusLabel } from "@/features/tasks/model/task-status-labels";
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
  const form = useManualTime(scope, initial, onSaved);
  const { t, locale } = useLocale(); const { draft } = form; const composition = useTimeComposition(form.entry.key, form.isCurrent); const errorId = useId(); const focusOwner = useRef<Element | null>(null); const root = useRef<HTMLFormElement>(null); const errorRef = useRef<HTMLParagraphElement>(null);
  const handledError = useRef<string | null>(null);
  const members = taskStore.members(scope, draft.projectId).filter(member => owner || member.id === ownMemberId);
  const labels = {
    Project: t({ key: "create.project" }), "Hourly Rate": t({ key: "projectDetail.hourly" }), "Time entry date": t({ key: "taskDetail.entryDate" }),
    HR: t({ key: "taskDetail.h" }), MIN: t({ key: "taskDetail.m" }), SEC: t({ key: "taskDetail.s" })
  };
  const definitions = taskStore.statuses(scope).items;
  const invalid = /Enter HR|at least one second/.test(form.error) ? "HR" : /Enter MIN/.test(form.error) ? "MIN" : /Enter SEC/.test(form.error) ? "SEC" : /hourly rate/.test(form.error) ? "Hourly Rate" : /date/i.test(form.error) ? "Time entry date" : /Select an available project/.test(form.error) ? "Project" : "";
  const invalidLabel = invalid ? labels[invalid] : "";
  // 기능 : 현재 제출이 소유한 초점만 첫 오류 입력 또는 저장 실패 안내로 복구한다.
  useEffect(function focusError() { if (form.error && !form.pending && form.isCurrent() && handledError.current !== form.error) { handledError.current = form.error; if (document.activeElement !== focusOwner.current && document.activeElement !== document.body) return; const target = invalidLabel ? root.current?.querySelector<HTMLElement>('[aria-label="' + invalidLabel + '"]') : errorRef.current; target?.focus(); } }, [form, invalidLabel]);
  // 기능 : 저장 요청을 즉시 취소하고 입력 이력에서 복귀한다.
  function close() { if (form.cancel()) onClose(); }
  return <Dialog title={t({ key: "taskDetail.addTimeEntry" })} className="manual-time-dialog" onClose={close}><form ref={root} aria-describedby={form.error ? errorId : undefined} onSubmit={event => { event.preventDefault(); if (!composition.blocked() && form.isCurrent() && !form.isPending()) { handledError.current = null; focusOwner.current = document.activeElement; void form.save(); } }} onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear} onKeyDownCapture={event => { if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }}>
    <fieldset disabled={form.pending} className="manual-time-fields">
      <TimePicker label={t({ key: "create.project" })} errorId={invalid === "Project" ? errorId : undefined} placeholder={t({ key: "taskDetail.pickProject" })} value={draft.projectId} options={projects.map(project => ({ id: project.id, label: project.name, detail: project.clientName }))} onChange={projectId => { form.change({ projectId, taskId: "", memberId: ownMemberId, rate: "" }); }} />
      <div className="manual-time-columns"><TimePicker clearable label={t({ key: "taskDetail.taskPicker" })} placeholder={t({ key: "taskDetail.pickTask" })} value={draft.taskId} options={[{ id: "", label: t({ key: "projectDetail.noTask" }) }, ...tasks.filter(task => task.projectId === draft.projectId).map(task => ({ id: task.id, label: task.title, detail: taskStatusLabel(locale, definitions.find(item => item.id === task.status) ?? { id: task.status, name: task.status }) + (task.dueDate ? " · " + task.dueDate : "") }))]} onChange={taskId => form.change({ taskId })} /><TimePicker label={t({ key: "taskDetail.projectMember" })} placeholder={t({ key: "taskDetail.pickMember" })} value={draft.memberId} options={members.map(member => ({ id: member.id, label: member.name }))} onChange={memberId => form.change({ memberId })} /></div>
      <div className="manual-time-columns manual-time-values"><div><label>{t({ key: "projectDetail.hourly" })} <Info size={12} aria-label={t({ key: "taskDetail.optionalRate" })} /><input aria-label={t({ key: "projectDetail.hourly" })} aria-invalid={invalid === "Hourly Rate" || undefined} aria-describedby={invalid === "Hourly Rate" ? errorId : undefined} inputMode="decimal" placeholder="100.0" value={draft.rate} onChange={event => form.change({ rate: event.target.value })} /></label><label>{t({ key: "taskDetail.notes" })}<textarea aria-label={t({ key: "taskDetail.notes" })} placeholder={t({ key: "taskDetail.noteHint" })} maxLength={4000} value={draft.note} onChange={event => form.change({ note: event.target.value })} /></label></div><div><strong>{t({ key: "taskDetail.timeDate" })}</strong><div className="manual-duration">{([['hours', 'HR'], ['minutes', 'MIN'], ['seconds', 'SEC']] as const).map(([key, label]) => <label key={key}>{labels[label]}<input aria-label={labels[label]} aria-invalid={invalid === label || undefined} aria-describedby={invalid === label ? errorId : undefined} inputMode="numeric" placeholder="00" maxLength={4} value={draft[key]} onChange={event => form.change({ [key]: event.target.value })} /></label>)}</div><TimeDate errorId={invalid === "Time entry date" ? errorId : undefined} hideLabel value={draft.day} onChange={day => form.change({ day })} label={t({ key: "taskDetail.entryDate" })} /></div></div>
      <label className="manual-log"><input type="checkbox" checked={draft.withoutTimer} onChange={event => form.change({ withoutTimer: event.target.checked })} /> {t({ key: "taskDetail.logManually" })}</label>
      {!draft.withoutTimer && <p>{t({ key: "taskDetail.timerMode" })}</p>}
    </fieldset>{form.error && <p ref={errorRef} id={errorId} className="manual-time-error" role="alert" tabIndex={-1}>{locale === "en" ? form.error : t({ key: invalid === "HR" || invalid === "MIN" || invalid === "SEC" ? "taskDetail.durationError" : invalid === "Hourly Rate" ? "projectDetail.rateError" : invalid === "Time entry date" ? "projectDetail.dateError" : invalid === "Project" ? "taskWork.projectError" : "common.errorMessage" })}</p>}
    <footer><button type="button" className="manual-cancel" onClick={close}>{t({ key: "common.cancel" })}</button><button type="submit" className="client-primary" disabled={form.pending}>{t({ key: form.pending ? "taskDetail.addingTime" : "taskDetail.saveTime" })}</button></footer>
  </form></Dialog>;
}
