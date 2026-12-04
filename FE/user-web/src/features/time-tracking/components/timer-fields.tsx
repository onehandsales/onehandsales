import { Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useProjects } from "@/features/projects/data-access";
import { useTasks } from "@/features/tasks/data-access";
import type { TimeFields } from "../model/time-types";
import { TimePicker } from "./time-picker";
import { TimeDate } from "./time-date";
import { useTimeEntry } from "../hooks/use-time-entry";
import { useTimeReadRetry } from "../hooks/use-time-read-retry";
// 기능 : 타이머의 프로젝트·작업·업무일·요율·메모 초안을 기존 ID 선택지와 연결한다.
export function TimerFields({ fields, onChange: commit, disabled }: { fields: TimeFields; onChange: (fields: TimeFields) => boolean; disabled: boolean }) {
  const projects = useProjects(); const tasks = useTasks(); const [changed, setChanged] = useState(false); const entry = useTimeEntry(); const retry = useTimeReadRetry([projects, tasks]);
  const fieldsRef = useRef<HTMLFieldSetElement>(null); const retried = useRef<HTMLElement | null>(null);
  // 기능 : 선택지 재조회가 성공하면 사라진 재시도 버튼에서 첫 입력으로 초점을 연결한다.
  useEffect(function focusAfterRetry() { if (retried.current && !projects.isFetching && !tasks.isFetching && !projects.error && !tasks.error) { const previous = retried.current; retried.current = null; if (entry.isCurrent() && (document.activeElement === previous || document.activeElement === document.body)) fieldsRef.current?.querySelector<HTMLInputElement>('input')?.focus(); } }, [projects.isFetching, tasks.isFetching, projects.error, tasks.error, entry]);
  // 기능 : 실행 초안 반영 안내를 완료 시간 행 생성과 분리한다.
  function onChange(next: TimeFields) { if (!disabled && entry.isCurrent() && commit(next)) setChanged(true); }
  if (projects.isPending || tasks.isPending) return <p role="status">Loading time options…</p>;
  if (projects.error || tasks.error) return <div role="alert">{(projects.error ?? tasks.error)?.message}<button type="button" onClick={event => { if (retry()) retried.current = event.currentTarget; }}>Retry options</button></div>;
  return <fieldset ref={fieldsRef} className="time-fields" disabled={disabled}>
    {changed && <span className="time-changes-saved" role="status">Changes Saved</span>}
    <TimePicker label="Project" value={fields.projectId} placeholder="Select a project" disabled={disabled} options={(projects.data ?? []).map(project => ({ id: project.id, label: project.name, detail: project.clientName }))} onChange={projectId => { const project = projects.data?.find(row => row.id === projectId); onChange({ ...fields, projectId, taskId: "", rate: project ? String(project.settings.rateMinor / 100) : "" }); }} />
    <TimePicker clearable label="Task" value={fields.taskId} placeholder="Select a task or type a new one" disabled={disabled || !fields.projectId} options={[{ id: "", label: "No task" }, ...(tasks.data ?? []).filter(task => task.projectId === fields.projectId).map(task => ({ id: task.id, label: task.title, detail: task.status + (task.dueDate ? " · " + task.dueDate : "") }))]} onChange={taskId => onChange({ ...fields, taskId })} />
    <div className="time-date-rate"><TimeDate value={fields.day} onChange={day => onChange({ ...fields, day })} disabled={disabled} /><label>Rate <span className="time-rate-help" tabIndex={0} aria-label="Hours without a rate can still be added to invoices or tracked internally."><Info size={12} /><span role="tooltip">Hours without a rate can still be added to invoices or tracked internally.</span></span><input aria-label="Rate" inputMode="decimal" placeholder="50.00" value={fields.rate} onChange={event => onChange({ ...fields, rate: event.target.value })} /></label></div>
    <textarea aria-label="Time notes" placeholder="What are you working on?" maxLength={4000} value={fields.note} onChange={event => onChange({ ...fields, note: event.target.value })} />
  </fieldset>;
}
