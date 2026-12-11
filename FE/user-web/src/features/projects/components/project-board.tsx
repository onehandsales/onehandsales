import type { ProjectNotice } from "../model/project-notice";
import { useLocale } from "@/lib/i18n/use-locale";
import { ArrowRightLeft } from "lucide-react";
import { projectStageLabels } from "../model/project-stage-labels";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useBoardScroll } from "../hooks/use-board-scroll";
import { useProjectAction } from "../hooks/use-project-action";
import { useProjects } from "../hooks/use-projects";
import { ProjectCreateLink } from "./project-create-link";
import { ProjectActionMenu } from "./project-action-menu";
import { ProjectMoveDialog } from "./project-move-dialog";
import { ProjectTagsDialog } from "./project-tags-dialog";
import { projectStages } from "../model/project-types";
import type { ProjectStage, ProjectView } from "../model/project-types";
// 기능 : 단계별 같은 ID 카드·건수와 드래그/키보드 이동·태그 모달을 원본 저장에 연결한다.
export function ProjectBoard({ projects, onUnavailable }: { projects: ProjectView[]; onUnavailable: (notice: ProjectNotice) => void }) {
  const root = useBoardScroll(projects); const { t, locale } = useLocale(); const query = useProjects(); const action = useProjectAction(); const [dragging, setDragging] = useState<string | null>(null); const dragId = useRef<string | null>(null); const [moving, setMoving] = useState<string | null>(null); const [tags, setTags] = useState<string | null>(null); const [last, setLast] = useState<{ id: string; stage: ProjectStage; beforeId: string | null } | null>(null); const [focus, setFocus] = useState<{ id: string; stage: ProjectStage } | null>(null);
  const focusOwner = useRef<Element | null>(null);
  // 기능 : 이동한 카드가 가진 초점만 새 위치로 옮기고 사용자가 선택한 외부 제어는 보존한다.
  useEffect(function focusMoved() {
    if (!focus || !query.data?.some(project => project.id === focus.id && project.stage === focus.stage)) return;
    const board = root.current;
    const card = Array.from(board?.querySelectorAll<HTMLElement>("[data-project-id]") ?? []).find(node => node.dataset.projectId === focus.id);
    if (action.isCurrent() && (document.activeElement === document.body || document.activeElement === focusOwner.current || card?.contains(document.activeElement))) {
      const target = card?.querySelector<HTMLAnchorElement>("a") ?? board;
      target?.focus();
    }
    setFocus(null);
    focusOwner.current = null;
  }, [focus, query.data, root, action]);
  // 기능 : 드롭 지연/실패는 원래 배치를 유지하고 마지막 재시도 위치만 기억한다.
  async function move(id: string, stage: ProjectStage, beforeId: string | null) { const project = query.data?.find(item => item.id === id); if (!project || !action.isCurrent()) return; focusOwner.current = root.current?.contains(document.activeElement) ? document.activeElement : null; setLast({ id, stage, beforeId }); if (await action.run({ type: "move", projectId: id, revision: project.revision, stage, beforeId }, true)) { setLast(null); setFocus({ id, stage }); } }
  // 기능 : 현재 실패 이동만 재시도하여 이전 버튼이 새 드롭과 초점 의도를 덮지 못하게 한다.
  function retry() { if (last && action.canRetry()) void move(last.id, last.stage, last.beforeId); }
  const movingProject = query.data?.find(item => item.id === moving);
  return <>{(action.pending || action.error) && <div className="project-move-feedback">{action.pending ? <p role="status">{t({ key: "project.moving" })}</p> : <p role="alert">{locale === "en" ? action.error : t({ key: "common.errorMessage" })}</p>}{action.error && last && !action.pending && <button onClick={retry}>{t({ key: "project.retryMove" })}</button>}<button onClick={() => { if (action.cancel()) setLast(null); }}>{t({ key: "project.cancelMove" })}</button></div>}<div className="project-board" ref={root} role="region" aria-label={t({ key: "project.board" })} tabIndex={0} onDragOver={event => { if (!dragId.current || !root.current) return; const rect = root.current.getBoundingClientRect(); if (event.clientX < rect.left + 50) root.current.scrollLeft -= 24; else if (event.clientX > rect.right - 50) root.current.scrollLeft += 24; }} onKeyDown={event => { if (event.key === "Escape" && dragging) { dragId.current = null; setDragging(null); } }}>
    {projectStages.map((stage, index) => { const items = projects.filter(project => project.stage === stage); const stageName = t({ key: projectStageLabels[stage] }); return <section className={`project-column ${dragging ? "project-drop-column" : ""}`} key={stage} aria-label={stageName} onDragOver={event => { if (dragId.current) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } }} onDrop={event => { event.preventDefault(); const id = dragId.current; if (!id) return; const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-project-id]")?.dataset.projectId : undefined; dragId.current = null; setDragging(null); if (target !== id) void move(id, stage, target ?? null); }}><div className="project-column-heading"><h2 className={`project-stage stage-${index}`}><span aria-hidden="true">●</span>{stageName}</h2><span>{items.length}</span><div className="project-column-actions"><ProjectCreateLink stage={stage} label={t({ key: "project.createIn", values: { stage: stageName } })}>＋</ProjectCreateLink><button aria-label={t({ key: "project.columnSettings", values: { stage: stageName } })} onClick={() => onUnavailable({ stage })}>•••</button></div></div>{items.map(project => <article className={`project-card ${dragging === project.id ? "project-card-dragging" : ""}`} key={project.id} data-project-id={project.id} draggable onDragStart={event => { dragId.current = project.id; setDragging(project.id); event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", project.id); }} onDragEnd={() => { dragId.current = null; setDragging(null); }}><Link className="project-card-link" draggable={false} to={`/app/projects/${encodeURIComponent(project.id)}`}><strong>{project.name}</strong><span>{project.clientName}</span>{project.tags.map(tag => <span className={`project-tag project-tag-${tag.color}`} key={tag.id}>{tag.name}</span>)}</Link><div className="project-card-actions"><ProjectActionMenu name={project.name} actions={[{ label: t({ key: "project.tags" }), run: () => setTags(project.id) }, ...(["project.complete", "project.archive", "project.delete"] as const).map(key => ({ label: t({ key }), run: () => onUnavailable({ action: { key }, projectName: project.name }) }))]} /></div><button className="project-keyboard-move" onClick={() => setMoving(project.id)} aria-label={t({ key: "project.moveNamed", values: { name: project.name } })}><ArrowRightLeft size={16} aria-hidden="true" />{t({ key: "project.move" })}</button></article>)}<ProjectCreateLink stage={stage} className="project-column-add" label={t({ key: "project.newIn", values: { stage: stageName } })}>＋ {t({ key: "project.new" })}</ProjectCreateLink></section>; })}</div>
    {movingProject && <ProjectMoveDialog project={movingProject} onClose={() => setMoving(null)} onMoved={stage => { focusOwner.current = document.activeElement; setMoving(null); setFocus({ id: movingProject.id, stage }); }} />}{tags && <ProjectTagsDialog projectId={tags} onClose={() => setTags(null)} />}
  </>;
}
