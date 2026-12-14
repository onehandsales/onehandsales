import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { taskStatusLabel } from "../model/task-status-labels";
import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { TaskStatusDefinition } from "../model/task-types";
import { useTaskEntry } from "../hooks/use-task-entry";
// 기능 : 필터의 한 번의 열림에 초안을 격리해 취소된 창의 이전 적용을 차단한다.
export function TaskFilters({ status, project, definitions, projects, fixedProject, onClose, onApply }: { status: string; project: string; definitions: TaskStatusDefinition[]; projects: [string, string][]; fixedProject: boolean; onClose: () => void; onApply: (values: Record<string, string>) => void }) {
  const entry = useTaskEntry();
  const { t, locale } = useLocale(); const closed = useRef(false); const [draft, setDraft] = useState({ status, project });
  // 기능 : 현재 필터만 닫고 이전 이벤트의 적용 가능성을 즉시 제거한다.
  function close() { if (!entry.isCurrent() || closed.current) return; closed.current = true; onClose(); }
  // 기능 : 현재 창의 확정 조건만 기존 URL 갱신 경로로 전달한다.
  function apply() { if (!entry.isCurrent() || closed.current) return; closed.current = true; onApply({ taskStage: draft.status, taskProjectFilter: draft.project }); }
  // 기능 : 열린 필터의 선택만 초안에 반영하고 취소된 창의 입력을 무시한다.
  function change(key: "status" | "project", value: string) { if (entry.isCurrent() && !closed.current) setDraft(previous => ({ ...previous, [key]: value })); }
  return <Dialog title={t({ key: "taskWork.filterTitle" })} onClose={close}><div className="task-filter-fields"><label>{t({ key: "taskWork.status" })}<select aria-label={t({ key: "taskWork.filterStatus" })} value={draft.status} onChange={event => change("status", event.currentTarget.value)}><option value="">{t({ key: "taskWork.allStatuses" })}</option>{definitions.map(item => <option key={item.id} value={item.id}>{taskStatusLabel(locale, item)}</option>)}</select></label>{!fixedProject && <label>{t({ key: "create.project" })}<select aria-label={t({ key: "taskWork.filterProject" })} value={draft.project} onChange={event => change("project", event.currentTarget.value)}><option value="">{t({ key: "taskWork.allProjects" })}</option>{projects.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>}<Button onClick={apply}>{t({ key: "project.apply" })}</Button><Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button></div></Dialog>;
}
