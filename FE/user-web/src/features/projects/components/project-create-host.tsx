import { useLocale } from "@/lib/i18n/use-locale";
import { useClients } from "@/features/clients";
import { useLocation,useNavigate,useSearchParams } from "react-router-dom";
import { useProjectEntry } from "../hooks/use-project-entry";
import { useProjects } from "../hooks/use-projects";
import type { Project,ProjectDraft,ProjectStage } from "../model/project-types";
import { projectStages } from "../model/project-types";
import { NewProjectDialog } from "./new-project-dialog";
// 기능 : 생성 query의 문맥을 검증하고 닫기/성공을 실제 URL navigation으로 연결한다.
export function ProjectCreateHost() {
  const { t, locale } = useLocale();
  const clients = useClients(); const projects = useProjects(); const entry = useProjectEntry(); const [params] = useSearchParams(); const navigate = useNavigate(); const location = useLocation();
  const origin: ProjectDraft["origin"] = params.get("projectOrigin") === "client" ? "client" : params.get("projectOrigin") === "column" ? "column" : "global";
  const clientId = origin === "client" ? params.get("projectClient") ?? "" : ""; const candidate = params.get("projectStage") as ProjectStage; const stage = projectStages.includes(candidate) ? candidate : "New Lead";
  const returnParams = new URLSearchParams(params);
  for (const key of ["create", "projectOrigin", "projectClient", "projectStage"]) returnParams.delete(key);
  const returnSearch = returnParams.size ? `?${returnParams}` : "";
  // 기능 : 생성 관련 query만 제거하고 원래 경로/선택 이력은 보존한다.
  function close() { if (!entry.isCurrent()) return; const next = new URLSearchParams(params); for (const key of ["create", "projectOrigin", "projectClient", "projectStage"]) next.delete(key); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true, state: location.state }); }
  // 기능 : 고객 문맥은 새 상세로, 전체/열 문맥은 생성된 카드가 있는 보드로 이동한다.
  function created(project: Project) { if (!entry.isCurrent()) return; void navigate(origin === "client" ? `/app/projects/${encodeURIComponent(project.id)}` : "/app/projects", { replace: true, state: { ...location.state, createdProjectId: project.id, createdStage: project.stage, ...(origin === "client" ? { clientWorkOrigin: { actorId: projects.scope.actorId, workspaceId: projects.scope.workspaceId, pathname: location.pathname, search: returnSearch, hash: location.hash, state: { ...location.state, createdClientId: undefined } } } : {}) } }); }
  const invalidClient = origin === "client" && clients.data && !clients.data.clients.some(client => client.id === clientId);
  const preparation = clients.isError || projects.isError ? <div role="alert"><p>{locale === "en" ? clients.error?.message ?? projects.error?.message : t({ key: "common.errorMessage" })}</p><button type="button" onClick={() => { if (!entry.isCurrent()) return; void clients.refetch(); void projects.refetch(); }}>{t({ key: "project.retryForm" })}</button></div> : invalidClient ? <p role="alert">{t({ key: "project.clientRestricted" })}</p> : projects.state.scenario === "empty" ? <p>{t({ key: "project.createRestricted" })}</p> : !clients.data || !projects.data ? <p role="status">{t({ key: "project.preparing" })}</p> : undefined;
  return <NewProjectDialog preparation={preparation} initial={{ name: "", clientId, origin, stage }} onClose={close} onCreated={created} />;
}
