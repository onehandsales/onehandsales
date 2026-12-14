import { useLocale } from "@/lib/i18n/use-locale";
import { projectStageLabels } from "../model/project-stage-labels";
import { useRef, useState, type FormEvent } from "react";
import { useProjectEntry } from "../hooks/use-project-entry";
import { Dialog } from "@/components/ui/dialog";
import { projectStages } from "../model/project-types";
import type { ProjectStage, ProjectView } from "../model/project-types";
// 기능 : 필터 초안은 취소 시 폐기하고 적용한 단계·고객 조건만 두 뷰에 전달한다.
export function ProjectFilters({ stage, clientId, projects, onClose, onApply }: { stage: ProjectStage | ""; clientId: string; projects: ProjectView[]; onClose: () => void; onApply: (stage: string, clientId: string) => void }) {
  const entry = useProjectEntry(); const { t } = useLocale(); const closed = useRef(false);
  // 기능 : 닫기 직후 이전 적용이나 취소 이벤트가 재실행되지 않게 한다.
  function close() { if (!entry.isCurrent() || closed.current) return; closed.current = true; onClose(); }
  // 기능 : 열린 현재 필터의 한 번의 적용만 URL에 전달한다.
  function apply(event: FormEvent) { event.preventDefault(); if (!entry.isCurrent() || closed.current) return; closed.current = true; onApply(draftStage, draftClient); }
  const [draftStage, setStage] = useState<string>(stage); const [draftClient, setClient] = useState(clientId); const clients = [...new Map(projects.map(project => [project.clientId, project.clientName])).entries()];
  return <Dialog title={t({ key: "project.filterTitle" })} onClose={close} footer={<><button className="client-secondary" onClick={close}>{t({ key: "common.cancel" })}</button><button className="client-primary" type="submit" form="project-filter-form">{t({ key: "project.apply" })}</button></>}><form id="project-filter-form" className="project-filter-form" onSubmit={apply}><label>{t({ key: "project.stage" })}<select aria-label={t({ key: "project.stage" })} value={draftStage} onChange={event => setStage(event.currentTarget.value)}><option value="">{t({ key: "project.allStages" })}</option>{projectStages.map(value => <option key={value} value={value}>{t({ key: projectStageLabels[value] })}</option>)}</select></label><label>{t({ key: "project.client" })}<select aria-label={t({ key: "project.client" })} value={draftClient} onChange={event => setClient(event.currentTarget.value)}><option value="">{t({ key: "project.allClients" })}</option>{draftClient && !clients.some(([id]) => id === draftClient) && <option value={draftClient}>{t({ key: "project.missingClient" })}</option>}{clients.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label><button type="button" className="client-text-action" onClick={() => { setStage(""); setClient(""); }}>{t({ key: "project.clearFilters" })}</button></form></Dialog>;
}
