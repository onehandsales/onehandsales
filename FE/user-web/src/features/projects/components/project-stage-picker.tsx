import { useLocale } from "@/lib/i18n/use-locale";
import { projectStageLabels } from "../model/project-stage-labels";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ProjectStage, ProjectView } from "../model/project-types";
import { projectStages } from "../model/project-types";
import { useProjectAction } from "../hooks/use-project-action";
// 기능 : 원본 단계 배지를 키보드로 선택하고 실패 시 이전 단계와 마지막 선택 의도를 보존한다.
export function ProjectStagePicker({ project }: { project: ProjectView }) {
  const { t, locale } = useLocale();
  const openRef = useRef(false); const generation = useRef(0); const renderedGeneration = generation.current;
  const [open, setOpen] = useState(false); const [target, setTarget] = useState<ProjectStage>(project.stage); const action = useProjectAction(); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menu = useRef<HTMLDivElement>(null);
  // 기능 : 실행 범위가 교체되면 이전 메뉴와 재시도 선택을 폐기한다.
  useEffect(function discardMenu() { openRef.current = false; generation.current++; setOpen(false); setTarget(project.stage); }, [action.key, project.id, project.stage]);
  // 기능 : 단계 메뉴에 초점을 주고 바깥 클릭으로 선택 없이 닫는다.
  useEffect(function followOpen() { if (!open) return; menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    // 기능 : 메뉴 밖 클릭은 현재 진행 중 저장값을 바꾸지 않는다.
    function outside(event: PointerEvent) { if (event.target instanceof Node && !root.current?.contains(event.target)) { openRef.current = false; generation.current++; setOpen(false); } }
    document.addEventListener("pointerdown", outside); return function cleanup() { document.removeEventListener("pointerdown", outside); };
  }, [open]);
  // 기능 : 빠른 다음 선택은 이전 요청을 취소하고 마지막 단계만 저장한다.
  function select(stage: ProjectStage) { if (!action.isCurrent() || !openRef.current || generation.current !== renderedGeneration) return; close(); apply(stage); }
  // 기능 : 열린 메뉴를 닫고 메뉴가 가진 초점만 호출 요소에 복귀한다.
  function close() { if (!action.isCurrent() || !openRef.current || generation.current !== renderedGeneration) return; openRef.current = false; generation.current++; setOpen(false); if (menu.current?.contains(document.activeElement)) trigger.current?.focus(); }
  // 기능 : 같은 틱의 연속 토글도 즉시 열림 의도에 반영하고 이전 메뉴 선택은 무효화한다.
  function toggle() { if (!action.isCurrent()) return; const opening = !openRef.current; openRef.current = opening; generation.current++; setOpen(opening); if (!opening && menu.current?.contains(document.activeElement)) trigger.current?.focus(); }
  // 기능 : 현재 단계 선택 또는 실패 재시도를 최신 이동 의도로 저장한다.
  function apply(stage: ProjectStage) { if (!action.isCurrent()) return; setTarget(stage); void action.run({ type: "move", projectId: project.id, revision: project.revision, stage, beforeId: null }, true); }
  // 기능 : 새 선택·취소 뒤의 이전 실패 버튼을 거부하고 현재 실패 단계만 재시도한다.
  function retry() { if (action.canRetry()) apply(target); }
  return <div className="project-stage-control" ref={root} onKeyDown={event => { if (open && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); } if (open && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); const buttons = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? []); const index = buttons.findIndex(button => button === document.activeElement); buttons[event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + buttons.length) % buttons.length]?.focus(); } }}><button ref={trigger} type="button" className={`project-stage stage-${projectStages.indexOf(project.stage)}`} aria-label={t({ key: "projectDetail.stage", values: { stage: t({ key: projectStageLabels[project.stage] }) } })} aria-expanded={open} aria-haspopup="menu" onClick={toggle} onKeyDown={event => { if (!open && event.key === "ArrowDown") { event.preventDefault(); toggle(); } }}><span aria-hidden="true">●</span>{t({ key: projectStageLabels[project.stage] })}<ChevronDown size={14} aria-hidden="true" /></button>{open && <div role="menu" aria-label={t({ key: "projectDetail.stages" })} className="project-stage-menu" ref={menu}>{projectStages.map((stage, index) => <button type="button" key={stage} role="menuitemradio" aria-checked={stage === project.stage} className={`project-stage stage-${index}`} onClick={() => select(stage)}><span aria-hidden="true">●</span>{t({ key: projectStageLabels[stage] })}</button>)}</div>}{!open && (action.pending || action.error) && <div className="project-stage-feedback">{action.pending ? <p role="status">{t({ key: "projectDetail.updatingStage" })}</p> : <p role="alert">{locale === "en" ? action.error : t({ key: "common.errorMessage" })}</p>}{action.error && !action.pending && <button onClick={retry}>{t({ key: "projectDetail.retryStage" })}</button>}<button onClick={action.cancel}>{t({ key: "projectDetail.cancelStage" })}</button></div>}</div>;
}
