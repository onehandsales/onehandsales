import { useEffect, useId, useRef, type FormEvent, type KeyboardEvent } from "react";
import { Info } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { ProjectView } from "@/features/projects";
import type { TaskView, TaskStore } from "@/features/tasks";
import { taskStatusLabel } from "@/features/tasks/data-access";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useManualTime } from "../hooks/use-manual-time";
import { useTimeComposition } from "../hooks/use-time-composition";
import type { ManualTimeDraft } from "../model/time-types";
import { TimeEntryError, type TimeEntryField } from "../model/time-entry-error";
import { TimePicker } from "./time-picker";
import { TimeDate } from "./time-date";
import { timeErrorMessage } from "./time-error-message";

const durationFields = [["hours", "taskDetail.h"], ["minutes", "taskDetail.m"], ["seconds", "taskDetail.s"]] as const;

// 기능 : 원본의 두 열 수동 시간 폼을 독립 초안·검증·취소·IME 저장 경계로 구성한다.
export function ManualTimeForm({ initial, scope, projects, tasks, taskStore, ownMemberId, owner, onClose, onSaved }: { initial: ManualTimeDraft; scope: PreviewScope; projects: ProjectView[]; tasks: TaskView[]; taskStore: TaskStore; ownMemberId: string; owner: boolean; onClose: () => void; onSaved: () => void }) {
  const { t, locale } = useLocale();
  const form = useManualTime(scope, initial, onSaved);
  const { draft } = form;
  const composition = useTimeComposition(form.entry.key, form.isCurrent);
  const errorId = useId();
  const focusOwner = useRef<Element | null>(null);
  const root = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const handledError = useRef<Error | null>(null);
  const members = taskStore.members(scope, draft.projectId).filter(member => owner || member.id === ownMemberId);
  const definitions = taskStore.statuses(scope).items;
  const invalidField = form.error instanceof TimeEntryError ? form.error.field : undefined;

  // 기능 : 현재 제출이 소유한 초점만 첫 오류 입력 또는 저장 실패 안내로 복구한다.
  useEffect(function focusError() {
    if (!form.error || form.pending || !form.isCurrent() || handledError.current === form.error) return;
    handledError.current = form.error;
    if (document.activeElement !== focusOwner.current && document.activeElement !== document.body) return;
    const field = invalidField ? root.current?.elements.namedItem(invalidField) : null;
    const target = field instanceof HTMLElement ? field : errorRef.current;
    target?.focus();
  }, [form, invalidField]);

  // 기능 : 같은 제출의 오류만 필드에 연결하고 표시 언어와 독립된 입력 이름을 유지한다.
  function fieldError(field: TimeEntryField) { return invalidField === field ? errorId : undefined; }

  // 기능 : 작업의 현재 상태 이름과 업무일을 원시 값 변경 없이 표시한다.
  function toTaskOption(task: TaskView) {
    const definition = definitions.find(item => item.id === task.status) ?? { id: task.status, name: task.status };
    const statusLabel = taskStatusLabel(locale, definition);
    const due = task.dueDate ? formatDateOnly(locale, task.dueDate) : "";
    return { id: task.id, label: task.title, detail: due ? `${statusLabel} · ${due}` : statusLabel };
  }

  // 기능 : 유효한 현재 방문의 제출만 시작하고 초점 복귀점을 기록한다.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (composition.blocked() || !form.isCurrent() || form.isPending()) return;
    handledError.current = null;
    focusOwner.current = document.activeElement;
    void form.save();
  }

  // 기능 : 조합 중 확정 또는 취소 키가 제출이나 모달 닫기로 전달되지 않게 한다.
  function guardComposition(event: KeyboardEvent<HTMLFormElement>) {
    if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  // 기능 : 저장 요청을 즉시 취소하고 입력 이력에서 복귀한다.
  function close() { if (form.cancel()) onClose(); }

  return <Dialog title={t({ key: "taskDetail.addTimeEntry" })} className="manual-time-dialog" onClose={close}>
    <form ref={root} noValidate aria-describedby={form.error ? errorId : undefined} onSubmit={submit}
      onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear}
      onKeyDownCapture={guardComposition}>
      <fieldset disabled={form.pending} className="manual-time-fields">
        <TimePicker name="projectId" label={t({ key: "create.project" })} errorId={fieldError("projectId")}
          placeholder={t({ key: "taskDetail.pickProject" })} value={draft.projectId}
          options={projects.map(project => ({ id: project.id, label: project.name, detail: project.clientName }))}
          onChange={projectId => form.change({ projectId, taskId: "", memberId: ownMemberId, rate: "" })} />
        <div className="manual-time-columns">
          <TimePicker name="taskId" clearable label={t({ key: "taskDetail.taskPicker" })} errorId={fieldError("taskId")}
            placeholder={t({ key: "taskDetail.pickTask" })} value={draft.taskId}
            options={[{ id: "", label: t({ key: "projectDetail.noTask" }) }, ...tasks.filter(task => task.projectId === draft.projectId).map(toTaskOption)]}
            onChange={taskId => form.change({ taskId })} />
          <TimePicker name="memberId" label={t({ key: "taskDetail.projectMember" })} errorId={fieldError("memberId")}
            placeholder={t({ key: "taskDetail.pickMember" })} value={draft.memberId}
            options={members.map(member => ({ id: member.id, label: member.name }))} onChange={memberId => form.change({ memberId })} />
        </div>
        <div className="manual-time-columns manual-time-values">
          <div>
            <label>{t({ key: "projectDetail.hourly" })} <Info size={12} aria-label={t({ key: "taskDetail.optionalRate" })} />
              <input name="rate" aria-label={t({ key: "projectDetail.hourly" })} aria-invalid={!!fieldError("rate") || undefined}
                aria-describedby={fieldError("rate")} inputMode="decimal" placeholder="100.0" value={draft.rate}
                onChange={event => form.change({ rate: event.target.value })} />
            </label>
            <label>{t({ key: "taskDetail.notes" })}
              <textarea name="note" aria-label={t({ key: "taskDetail.notes" })} aria-invalid={!!fieldError("note") || undefined}
                aria-describedby={fieldError("note")} placeholder={t({ key: "taskDetail.noteHint" })} maxLength={4000}
                value={draft.note} onChange={event => form.change({ note: event.target.value })} />
            </label>
          </div>
          <div>
            <strong>{t({ key: "taskDetail.timeDate" })}</strong>
            <div className="manual-duration">
              {durationFields.map(([key, message]) => <label key={key}>{t({ key: message })}
                <input name={key} aria-label={t({ key: message })} aria-invalid={!!fieldError(key) || undefined} aria-describedby={fieldError(key)}
                  inputMode="numeric" placeholder="00" maxLength={4} value={draft[key]}
                  onChange={event => form.change({ [key]: event.target.value })} />
              </label>)}
            </div>
            <TimeDate name="day" errorId={fieldError("day")} hideLabel value={draft.day} onChange={day => form.change({ day })}
              label={t({ key: "taskDetail.entryDate" })} />
          </div>
        </div>
        <label className="manual-log">
          <input name="withoutTimer" type="checkbox" aria-invalid={!!fieldError("withoutTimer") || undefined}
            aria-describedby={fieldError("withoutTimer")} checked={draft.withoutTimer} onChange={event => form.change({ withoutTimer: event.target.checked })} /> {t({ key: "taskDetail.logManually" })}
        </label>
        {!draft.withoutTimer && <p>{t({ key: "taskDetail.timerMode" })}</p>}
      </fieldset>
      {form.error && <p ref={errorRef} id={errorId} className="manual-time-error" role="alert" tabIndex={-1}>{t(timeErrorMessage(form.error))}</p>}
      <footer>
        <Button variant="secondary" className="manual-cancel" onClick={close}>{t({ key: "common.cancel" })}</Button>
        <Button type="submit" pending={form.pending} pendingLabel={{ key: "taskDetail.addingTime" }}>{t({ key: "taskDetail.saveTime" })}</Button>
      </footer>
    </form>
  </Dialog>;
}
