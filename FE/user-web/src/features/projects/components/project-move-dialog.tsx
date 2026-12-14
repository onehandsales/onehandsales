import { useLocale } from "@/lib/i18n/use-locale";
import { projectStageLabels } from "../model/project-stage-labels";
import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useProjects } from "../hooks/use-projects";
import { useProjectAction } from "../hooks/use-project-action";
import { projectStages } from "../model/project-types";
import type { ProjectStage, ProjectView } from "../model/project-types";
// 기능 : 드래그 없이 단계와 같은 열의 위치를 고르고 실패·취소 때 기존 배치를 유지한다.
export function ProjectMoveDialog({ project, onClose, onMoved }: { project: ProjectView; onClose: () => void; onMoved: (stage: ProjectStage) => void }) { const query = useProjects(); const { t, locale } = useLocale(); const closed = useRef(false); const action = useProjectAction(() => !closed.current); const [stage, setStage] = useState(project.stage); const [beforeId, setBefore] = useState(""); const latest = query.data?.find(item => item.id === project.id);
  // 기능 : 닫기 직후 이전 이동 제출과 완료가 실행되지 않도록 수명을 끝낸다.
  function close() { if (!action.isCurrent() || closed.current) return; action.stop(); closed.current = true; onClose(); }
  // 기능 : 현재 프로젝트 revision으로 명시한 이동 위치만 저장한다.
  async function submit() { if (!latest || action.pending || closed.current || !action.isCurrent()) return; if (await action.run({ type: "move", projectId: project.id, revision: latest.revision, stage, beforeId: beforeId || null })) { closed.current = true; onMoved(stage); } }
  return <Dialog title={t({ key: "project.moveTitle", values: { name: project.name } })} onClose={close} footer={<><button onClick={close}>{t({ key: "common.cancel" })}</button><button className="client-primary" type="submit" form="project-move-form" disabled={action.pending || !latest}>{t({ key: "project.move" })}</button></>}><form id="project-move-form" className="project-filter-form" onSubmit={event => { event.preventDefault(); void submit(); }}><label>{t({ key: "project.stage" })}<select aria-label={t({ key: "project.stage" })} value={stage} disabled={action.pending} onChange={event => { setStage(event.currentTarget.value as ProjectStage); setBefore(""); }}>{projectStages.map(value => <option key={value} value={value}>{t({ key: projectStageLabels[value] })}</option>)}</select></label><label>{t({ key: "project.position" })}<select aria-label={t({ key: "project.position" })} value={beforeId} disabled={action.pending} onChange={event => setBefore(event.currentTarget.value)}><option value="">{t({ key: "project.lastInStage" })}</option>{query.data?.filter(item => item.stage === stage && item.id !== project.id).map(item => <option key={item.id} value={item.id}>{t({ key: "project.before", values: { name: item.name } })}</option>)}</select></label>{!latest && <p role="alert">{t({ key: "project.missingProject" })}</p>}{action.pending && <p role="status">{t({ key: "project.moving" })}</p>}{action.error && <p role="alert" className="client-error">{locale === "en" ? action.error : t({ key: "common.errorMessage" })}</p>}</form></Dialog>;
}
