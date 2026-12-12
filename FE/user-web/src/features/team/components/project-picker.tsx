import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import type { TeamProject } from "../model/team-types";
import { useTeamEntry } from "../hooks/use-team-entry";
// 기능 : 선택한 프로젝트 chip과 키보드 가능한 체크 목록을 같은 초안 ID 집합에 연결한다.
export function ProjectPicker({ projects, value, disabled, all, onChange }: { projects: TeamProject[]; value: string[]; disabled: boolean; all: boolean; onChange: (update: (ids: string[]) => string[]) => void }) {
  const { t } = useLocale();
  const entry = useTeamEntry(); const restore = useRef(false);
  const [open, setOpen] = useState(false); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const id = useId();
  // 기능 : 제거한 chip이 소유하던 초점만 현재 선택기 버튼으로 복구한다.
  useEffect(function restoreRemovedControl() { if (!restore.current) return; restore.current = false; if (entry.isCurrent() && document.activeElement === document.body) trigger.current?.focus(); }, [value, entry]);
  // 기능 : 선택한 프로젝트만 최신 초안에서 제거하고 외부로 이동한 초점은 보존한다.
  function remove(projectId?: string) { if (!entry.isCurrent() || disabled || all) return; restore.current = !!root.current?.contains(document.activeElement); onChange(ids => projectId ? ids.filter(item => item !== projectId) : []); }
  // 기능 : 선택기 밖 클릭은 패널만 닫고 선택값과 외부 포커스를 유지한다.
  useEffect(function outside() { if (!open) return; function close(event: PointerEvent) { if (entry.isCurrent() && event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false); } document.addEventListener("pointerdown", close); return function cleanup() { document.removeEventListener("pointerdown", close); }; }, [open, entry]);
  return <div className="team-project-picker" ref={root} onBlur={event => { if (entry.isCurrent() && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} onKeyDown={event => { if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); if (!entry.isCurrent() || event.nativeEvent.isComposing || event.keyCode === 229) return; setOpen(false); trigger.current?.focus(); } }}>
    <span id={id + "-label"} className="team-field-label">{t({ key: "team.projects" })}</span>
    <div className="team-project-control">{all ? <span>{t({ key: "team.all" })}</span> : value.map(projectId => <span className="team-project-chip" key={projectId}>{projects.find(project => project.id === projectId)?.name}<button type="button" disabled={disabled} aria-label={t({ key: "team.removeProject", values: { name: projects.find(project => project.id === projectId)?.name ?? projectId } })} onClick={() => remove(projectId)}><X size={12} aria-hidden="true" /></button></span>)}
      {!all && value.length > 0 && <button type="button" className="team-project-clear" disabled={disabled} aria-label={t({ key: "team.clear" })} onClick={() => remove()}><X size={16} aria-hidden="true" /></button>}<button ref={trigger} type="button" className="team-project-trigger" aria-labelledby={id + "-label"} aria-expanded={open && !all} aria-controls={open && !all ? id : undefined} disabled={disabled || all} onClick={() => { if (entry.isCurrent() && !disabled && !all) setOpen(current => !current); }}>{!all && value.length === 0 && <span>{t({ key: "team.select" })}</span>}<ChevronDown size={16} aria-hidden="true" /></button>
    </div>
    {open && !all && <fieldset id={id} className="team-project-options"><legend className="sr-only">{t({ key: "team.availableProjects" })}</legend>{projects.length === 0 && <p role="status">{t({ key: "team.noneAssigned" })}</p>}{projects.map(project => <label key={project.id}><input type="checkbox" checked={value.includes(project.id)} disabled={disabled} onChange={() => { if (entry.isCurrent() && !disabled) onChange(ids => ids.includes(project.id) ? ids.filter(item => item !== project.id) : [...ids, project.id]); }} />{project.name}</label>)}</fieldset>}
  </div>;
}
