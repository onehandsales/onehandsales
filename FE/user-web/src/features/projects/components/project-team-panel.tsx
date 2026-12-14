import type { ProjectNotice } from "../model/project-notice";
import { useLocale } from "@/lib/i18n/use-locale";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { useProjectMembers } from "../hooks/use-project-members";
import type { ProjectView } from "../model/project-types";
// 기능 : 같은 팀 멤버/배정 ID를 프로젝트에서 조회하고 초대는 기존 G17 경로로 인계한다.
export function ProjectTeamPanel({ project, onUnavailable }: { project: ProjectView; onUnavailable: (notice: ProjectNotice) => void }) {
  const members = useProjectMembers(project);
  const { t } = useLocale();
  return <div className="project-team-layout"><section><div className="client-panel-title"><h2>{t({ key: "project.team" })}</h2><Link className="client-round" to="/app/settings/team" aria-label={t({ key: "projectDetail.invite" })}><Plus /></Link></div><div className="project-members">{members.length === 0 ? <p>{t({ key: "projectDetail.noMembers" })}</p> : members.map(member => <div key={member.id} data-member-id={member.id}><span className="project-member-avatar">{member.name.slice(0, 2).toUpperCase()}</span><div><strong>{member.name}</strong><span>{member.email}</span></div><button aria-label={t({ key: "projectDetail.removeMember", values: { name: member.name } })} onClick={() => onUnavailable({ key: "projectDetail.memberRemoval" })}><Trash2 size={16} /></button></div>)}</div></section><aside><h2>{t({ key: "projectDetail.collaborators" })}</h2><p>{t({ key: "projectDetail.collaboratorInvite" })}</p><p>{t({ key: "projectDetail.collaboratorAccess" })}</p><Link to="/app/settings/team">{t({ key: "projectDetail.seeDetails" })}</Link></aside></div>;
}
