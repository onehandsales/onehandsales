import type { ProjectNotice } from "../model/project-notice";
import { GitBranch, Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useProjectMembers } from "../hooks/use-project-members";
import type { ProjectView } from "../model/project-types";
import { projectTabs, type ProjectTab } from "../model/project-tabs";
import { ProjectStagePicker } from "./project-stage-picker";
import { ProjectActionMenu } from "./project-action-menu";
import { ProjectNameEditor } from "./project-name-editor";

const tabLabels = {
  Overview: "projectDetail.overview",
  Invoices: "page.invoices",
  Tasks: "page.tasks",
  "Time Tracking": "projectDetail.time",
  Team: "projectDetail.team",
  Settings: "projectDetail.settings",
} as const satisfies Record<ProjectTab, string>;
const actionKeys = ["projectDetail.previewClient", "projectDetail.previewCollaborator", "project.complete", "projectDetail.archive", "projectDetail.delete"] as const;

// 기능 : 고객과 프로젝트 이름을 먼저 보여주고 단계·팀·작업 메뉴와 상세 보기를 연결한다.
export function ProjectHeader({ project, tab, onTab, onUnavailable, onUpdated }: { project: ProjectView; tab: ProjectTab; onTab: (tab: ProjectTab) => void; onUnavailable: (notice: ProjectNotice) => void; onUpdated: () => void }) {
  const location = useLocation();
  const { t } = useLocale();
  const [firstMember] = useProjectMembers(project);
  return <header className="project-detail-heading">
    <div className="project-context-row">
      <Link to={`/app/clients/${encodeURIComponent(project.clientId)}`} state={{ searchReturn: location.state?.searchReturn }}>
        <span className="project-member-avatar" aria-hidden="true">{project.clientName.split(/\s+/).slice(0, 2).map(name => name[0]).join("")}</span>
        {project.clientName}
      </Link>
    </div>
    <div className="project-title-row">
      <ProjectNameEditor project={project} onSaved={onUpdated} />
      <ProjectStagePicker project={project} />
      <ProjectActionMenu name={project.name} width={232} label={t({ key: "projectDetail.actions" })}
        actions={actionKeys.map(key => {
          const label = t({ key });
          return { label, run: () => onUnavailable({ key }) };
        })} />
    </div>
    <div className="project-header-tools">
      <Button variant="quiet" onClick={() => onUnavailable({ key: "projectDetail.automations" })}>
        <GitBranch size={16} aria-hidden="true" />{t({ key: "projectDetail.automations" })}
      </Button>
      <span className="project-people">
        {firstMember && <span className="project-member-avatar" title={firstMember.name}>{firstMember.name.slice(0, 2).toUpperCase()}</span>}
        <Button variant="quiet" aria-label={t({ key: "projectDetail.addTeam" })} onClick={() => onTab("Team")}><Plus size={18} aria-hidden="true" /></Button>
      </span>
    </div>
    <nav aria-label={t({ key: "projectDetail.sections" })}>
      {projectTabs.map(name => <button key={name} type="button" aria-current={name === tab ? "page" : undefined} onClick={() => onTab(name)}>{t({ key: tabLabels[name] })}</button>)}
    </nav>
  </header>;
}
