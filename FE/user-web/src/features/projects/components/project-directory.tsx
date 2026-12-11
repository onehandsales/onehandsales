import type { ProjectNotice } from "../model/project-notice";
import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { Columns3, List, ListFilter, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import type { ProjectView } from "../model/project-types";
import { readProjectView, selectProjectViews } from "../model/project-view";
import { ProjectBoard } from "./project-board";
import { ProjectTable } from "./project-table";
import { ProjectFilters } from "./project-filters";
import { useProjectDirectory } from "../hooks/use-project-directory";
import { ProjectCreateLink } from "./project-create-link";

// 기능 : 같은 프로젝트 집합에서 검색·필터·보기 전환을 제공하고 생성 진입을 제목 옆에 둔다.
export function ProjectDirectory({ projects, onUnavailable }: { projects: ProjectView[]; onUnavailable: (notice: ProjectNotice) => void }) {
  const { t } = useLocale();
  const [params] = useSearchParams();
  const location = useLocation();
  const directory = useProjectDirectory();
  const options = readProjectView(params);
  const searchField = useRef<HTMLInputElement>(null);
  const [filters, setFilters] = useState(false);
  const visible = selectProjectViews(projects, options);
  const hasFilters = !!(options.stage || options.clientId);
  const filtered = !!options.search || hasFilters;
  const viewKey = `${location.key}:${directory.scopeKey}`;

  // 기능 : 새 목록 이력에서는 적용하지 않은 필터 창을 닫는다.
  useEffect(function discardMovedDrafts() { setFilters(false); }, [location.key, directory.scopeKey]);
  // 기능 : 현재 방문에서만 새 필터 초안을 연다.
  function openFilters() { if (directory.isCurrent()) setFilters(true); }
  // 기능 : 현재 필터의 확정 조건을 URL에 반영하고 창을 닫는다.
  function applyFilters(stage: string, client: string) {
    if (!directory.isCurrent()) return;
    setFilters(false);
    directory.update({ stage, client });
  }
  // 기능 : 검색과 필터를 지운 뒤 사라지는 버튼의 초점을 검색 입력으로 옮긴다.
  function clearFilters() {
    if (!directory.isCurrent()) return;
    directory.update({ q: "", stage: "", client: "" });
    searchField.current?.focus();
  }

  return <div className="project-directory">
    <header className="project-directory-heading">
      <h1>{t({ key: "page.projects" })}</h1>
      <ProjectCreateLink className="client-primary"><Plus size={18} aria-hidden="true" />{t({ key: "project.new" })}</ProjectCreateLink>
    </header>
    <div className="project-list-tools">
      <label className="client-search">
        <Search size={18} aria-hidden="true" />
        <input ref={searchField} aria-label={t({ key: "project.search" })} placeholder={t({ key: "project.search" })} value={directory.value}
          onChange={event => directory.change(event.currentTarget.value)} onCompositionStart={directory.start}
          onCompositionEnd={event => directory.finish(event.currentTarget.value)} />
      </label>
      <Button variant="secondary" className="project-filter" aria-pressed={hasFilters} onClick={openFilters}>
        <ListFilter size={17} aria-hidden="true" /> {t({ key: "project.filters" })}
      </Button>
      {filtered && <Button variant="quiet" className="client-text-action" onClick={clearFilters}>{t({ key: "project.clear" })}</Button>}
      <nav className="project-view-switch" aria-label={t({ key: "project.views" })}>
        <button type="button" aria-current={options.view === "board" ? "page" : undefined} onClick={() => directory.view("board")}><Columns3 size={16} aria-hidden="true" />{t({ key: "project.boardView" })}</button>
        <button type="button" aria-current={options.view === "list" ? "page" : undefined} onClick={() => directory.view("list")}><List size={16} aria-hidden="true" />{t({ key: "project.listView" })}</button>
      </nav>
    </div>
    {!visible.length && <p role="status" className="project-no-results">{t({ key: filtered ? "project.noMatch" : "project.empty" })}</p>}
    {/* 이유 : 정렬은 같은 표의 행만 변경하고 열 제목의 키보드 초점은 유지한다. */}
    {options.view === "board" ? <ProjectBoard key={viewKey} projects={visible} onUnavailable={onUnavailable} /> : <ProjectTable key={directory.scopeKey} projects={visible} options={options} onSort={directory.sort} onUnavailable={onUnavailable} />}
    {filters && <ProjectFilters stage={options.stage} clientId={options.clientId} projects={projects} onClose={() => setFilters(false)} onApply={applyFilters} />}
  </div>;
}
