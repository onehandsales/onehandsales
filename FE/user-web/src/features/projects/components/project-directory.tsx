import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { ListFilter, Search } from "lucide-react";
import type { ProjectView } from "../model/project-types";
import { readProjectView, selectProjectViews } from "../model/project-view";
import { ProjectBoard } from "./project-board";
import { ProjectTable } from "./project-table";
import { ProjectFilters } from "./project-filters";
import { useProjectDirectory } from "../hooks/use-project-directory";
import { ProjectCreateLink } from "./project-create-link";
// 기능 : 보드·표가 같은 검색/필터/정렬 URL을 사용하게 하고 초안 필터를 저장 데이터와 분리한다.
export function ProjectDirectory({ projects, onUnavailable }: { projects: ProjectView[]; onUnavailable: (title: string) => void }) {
  const [params] = useSearchParams(); const location = useLocation(); const directory = useProjectDirectory(); const { update } = directory; const options = readProjectView(params); const [filters, setFilters] = useState(false); const visible = selectProjectViews(projects, options); const filtered = !!(options.search || options.stage || options.clientId);
  // 기능 : 새 목록 이력에서는 적용하지 않은 필터 창을 닫는다.
  useEffect(function discardMovedDrafts() { setFilters(false); }, [location.key, directory.scopeKey]);
  // 기능 : 현재 방문에서만 새 필터 초안을 연다.
  function openFilters() { if (directory.isCurrent()) setFilters(true); }
  // 기능 : 현재 필터의 확정 조건을 URL에 반영하고 창을 닫는다.
  function applyFilters(stage: string, client: string) { if (!directory.isCurrent()) return; setFilters(false); update({ stage, client }); }
  return <><header className="clients-heading"><h1>Projects</h1><nav aria-label="Project views"><button aria-current={options.view === "board" ? "page" : undefined} onClick={() => directory.view("board")}>Board View</button><button aria-current={options.view === "list" ? "page" : undefined} onClick={() => directory.view("list")}>List View</button></nav></header><div className="projects-body"><div className="project-list-tools"><label className="client-search"><Search size={18} aria-hidden="true" /><input aria-label="Search projects" placeholder="Search..." value={directory.value} onChange={event => directory.change(event.currentTarget.value)} onCompositionStart={directory.start} onCompositionEnd={event => directory.finish(event.currentTarget.value)} /></label><button className="project-filter" aria-pressed={!!(options.stage || options.clientId)} onClick={openFilters}><ListFilter size={17} aria-hidden="true" />Filters{(options.stage || options.clientId) && <span> •</span>}</button>{filtered && <button className="client-text-action" onClick={() => update({ q: "", stage: "", client: "" })}>Clear search and filters</button>}<ProjectCreateLink className="client-primary">New Project</ProjectCreateLink></div>{!visible.length && <p role="status" className="project-no-results">{filtered ? "No matching projects." : "No projects yet."}</p>}{options.view === "board" ? <ProjectBoard key={`${location.key}:${directory.scopeKey}`} projects={visible} onUnavailable={onUnavailable} /> : <ProjectTable key={`${location.key}:${directory.scopeKey}`} projects={visible} options={options} onSort={directory.sort} onUnavailable={onUnavailable} />}</div>{filters && <ProjectFilters stage={options.stage} clientId={options.clientId} projects={projects} onClose={() => setFilters(false)} onApply={applyFilters} />}</>;
}
