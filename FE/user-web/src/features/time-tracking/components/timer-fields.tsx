import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { useEffect, useId, useRef, useState } from "react";
import { useProjects } from "@/features/projects/data-access";
import { taskStatusLabel, useTasks } from "@/features/tasks/data-access";
import type { TimeFields } from "../model/time-types";
import { TimePicker } from "./time-picker";
import { TimeDate } from "./time-date";
import { useTimeEntry } from "../hooks/use-time-entry";
import { useTimeReadRetry } from "../hooks/use-time-read-retry";
// 기능 : 타이머의 프로젝트·작업·업무일·요율·메모 초안을 기존 ID 선택지와 연결한다.
export function TimerFields({ fields, onChange: commit, disabled }: { fields: TimeFields; onChange: (fields: Partial<TimeFields>) => boolean; disabled: boolean }) {
  const { t, locale } = useLocale();
  const rateHelp = useId();
  const projects = useProjects(); const tasks = useTasks(); const [changed, setChanged] = useState(false); const entry = useTimeEntry(); const retry = useTimeReadRetry([projects, tasks]);
  const fieldsRef = useRef<HTMLFieldSetElement>(null); const retried = useRef<HTMLElement | null>(null);
  // 기능 : 선택지 재조회가 성공하면 사라진 재시도 버튼에서 첫 입력으로 초점을 연결한다.
  useEffect(function focusAfterRetry() { if (retried.current && !projects.isFetching && !tasks.isFetching && !projects.error && !tasks.error) { const previous = retried.current; retried.current = null; if (entry.isCurrent() && (document.activeElement === previous || document.activeElement === document.body)) fieldsRef.current?.querySelector<HTMLInputElement>('input')?.focus(); } }, [projects.isFetching, tasks.isFetching, projects.error, tasks.error, entry]);
  // 기능 : 실행 초안 반영 안내를 완료 시간 행 생성과 분리한다.
  function onChange(next: Partial<TimeFields>) { if (!disabled && entry.isCurrent() && commit(next)) setChanged(true); }
  if (projects.isPending || tasks.isPending) return <p role="status">{t({ key: "common.loading" })}</p>;
  if (projects.isError || tasks.isError) return <div role="alert">
    <p>{t({ key: "common.errorMessage" })}</p>
    <Button variant="secondary" onClick={event => { if (retry()) retried.current = event.currentTarget; }}>{t({ key: "time.optionsRetry" })}</Button>
  </div>;
  const statuses = tasks.store.statuses(tasks.scope).items;
  return <fieldset ref={fieldsRef} className="time-fields" disabled={disabled}>
    {changed && <span className="time-changes-saved" role="status">{t({ key: "time.changes" })}</span>}
    <TimePicker label={t({ key: "create.project" })} value={fields.projectId} placeholder={t({ key: "taskDetail.pickProject" })}
      disabled={disabled} options={(projects.data ?? []).map(project => ({ id: project.id, label: project.name, detail: project.clientName }))}
      onChange={projectId => {
        const project = projects.data?.find(row => row.id === projectId);
        onChange({ projectId, taskId: "", rate: project ? String(project.settings.rateMinor / 100) : "" });
      }} />
    <TimePicker clearable label={t({ key: "taskDetail.taskPicker" })} value={fields.taskId} placeholder={t({ key: "taskDetail.pickTask" })}
      disabled={disabled || !fields.projectId} options={[{ id: "", label: t({ key: "projectDetail.noTask" }) },
        ...(tasks.data ?? []).filter(task => task.projectId === fields.projectId).map(task => {
          const status = taskStatusLabel(locale, statuses.find(item => item.id === task.status) ?? { id: task.status, name: task.status });
          const due = task.dueDate ? formatDateOnly(locale, task.dueDate) : "";
          return { id: task.id, label: task.title, detail: due ? `${status} · ${due}` : status };
        })]} onChange={taskId => onChange({ taskId })} />
    <div className="time-date-rate">
      <TimeDate value={fields.day} onChange={day => onChange({ day })} disabled={disabled} />
      <label>{t({ key: "time.rate" })}
        <input aria-label={t({ key: "time.rate" })} aria-describedby={rateHelp} inputMode="decimal" placeholder="50.00"
          value={fields.rate} onChange={event => onChange({ rate: event.target.value })} />
      </label>
    </div>
    <small className="time-field-hint" id={rateHelp}>{t({ key: "time.rateHelp" })}</small>
    <label>{t({ key: "time.notes" })}
      <textarea aria-label={t({ key: "time.notes" })} placeholder={t({ key: "time.notesHint" })} maxLength={4000}
        value={fields.note} onChange={event => onChange({ note: event.target.value })} />
    </label>
  </fieldset>;
}
