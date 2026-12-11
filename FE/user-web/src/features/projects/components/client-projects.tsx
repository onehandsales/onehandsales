import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { Link, useLocation } from "react-router-dom";
import { Plus } from "lucide-react";
import { useProjects } from "../hooks/use-projects";
import { ProjectCreateLink } from "./project-create-link";
const stageKeys = { "New Lead": "clientRelated.newLead", "Proposal Sent": "clientRelated.proposalSent", "Contract Signed": "clientRelated.contractSigned", "In Progress": "clientRelated.inProgress", "In Review": "clientRelated.inReview" } as const;
// 기능 : 고객의 같은 프로젝트 원본과 생성 진입을 표시하고 상세 링크에 검색 출발 정보를 보존한다.
export function ClientProjects({ clientId }: { clientId: string }) {
  const { t } = useLocale(); const location = useLocation(); const query = useProjects();
  const projects = query.data?.filter(project => project.clientId === clientId) ?? [];
  return <section><div className="client-panel-title"><h2>{t({ key: "clientRelated.projects" })}</h2><ProjectCreateLink clientId={clientId} className="client-round" label={t({ key: "clientRelated.addProject" })}><Plus aria-hidden="true" /></ProjectCreateLink></div>
    {query.isPending ? <p role="status">{t({ key: "clientRelated.projectsLoading" })}</p> : query.isError ? <div role="alert"><p>{t({ key: "clientRelated.projectsError" })}</p><Button variant="secondary" pending={query.isFetching} onClick={() => void query.refetch()}>{t({ key: "clientRelated.projectsRetry" })}</Button></div> : projects.length ? <div className="client-project-list">{projects.map(project => <Link key={project.id} to={`/app/projects/${encodeURIComponent(project.id)}`} state={{ ...location.state, clientWorkOrigin: { actorId: query.scope.actorId, workspaceId: query.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: { ...location.state, createdClientId: undefined } } }}><strong>{project.name}</strong><span>{t({ key: stageKeys[project.stage] })}</span></Link>)}</div> : <div className="client-empty client-empty-projects">{t({ key: "clientRelated.noProjects" })}</div>}
  </section>;
}
