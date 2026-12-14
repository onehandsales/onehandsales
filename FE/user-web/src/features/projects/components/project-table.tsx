import type { ProjectNotice } from "../model/project-notice";
import { CalendarDays, ChevronsUpDown } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import { projectStageLabels } from "../model/project-stage-labels";
import type { ProjectView } from "../model/project-types";
import { projectDate, projectMoney, type ProjectViewOptions } from "../model/project-view";
import { ProjectActionMenu } from "./project-action-menu";

const projectActions = ["project.complete", "project.archive", "project.delete"] as const;

// 기능 : 같은 프로젝트의 진행 단계·고객·날짜·금액을 비교하고 정렬과 상세 진입을 연결한다.
export function ProjectTable({ projects, options, onSort, onUnavailable }: { projects: ProjectView[]; options: ProjectViewOptions; onSort: (sort: "title" | "start") => void; onUnavailable: (notice: ProjectNotice) => void }) {
  const navigate = useNavigate();
  const { t, locale } = useLocale();
  const direction = options.direction === "asc" ? "ascending" : "descending";

  // 기능 : 메뉴와 행 링크에서 같은 프로젝트 상세 주소를 사용한다.
  function renderProject(project: ProjectView) {
    const path = `/app/projects/${encodeURIComponent(project.id)}`;
    const stage = t({ key: projectStageLabels[project.stage] });

    return <tr key={project.id} data-project-id={project.id}>
      <td>
        <Link to={path}><strong>{project.name}</strong></Link>
        <span className="project-table-stage">{t({ key: "project.stageLabel", values: { stage } })}</span>
      </td>
      <td><Link className="project-client-cell" to={`/app/clients/${encodeURIComponent(project.clientId)}`}>{project.clientName}</Link></td>
      <td>{project.tags.map(tag => <span className={`project-tag project-tag-${tag.color}`} key={tag.id}>{tag.name}</span>)}</td>
      <td><span className="project-start-date">
        {project.startDate && <CalendarDays size={16} aria-hidden="true" />}
        {projectDate(project.startDate, locale)}
      </span></td>
      <td className="project-money">{projectMoney(project.money.dueMinor, project.money.currency, locale)}</td>
      <td className="project-money">{projectMoney(project.money.paidMinor, project.money.currency, locale)}</td>
      <td><ProjectActionMenu name={project.name} actions={[
        { label: t({ key: "project.view" }), run: () => { void navigate(path); } },
        ...projectActions.map(key => ({
          label: t({ key }),
          run: () => onUnavailable({ action: { key }, projectName: project.name }),
        })),
      ]} /></td>
    </tr>;
  }

  return <div className="project-table-scroll" role="region" aria-label={t({ key: "project.list" })} tabIndex={0}>
    <table className="project-table">
      <thead><tr>
        <th scope="col" aria-sort={options.sort === "title" ? direction : undefined}>
          <button type="button" onClick={() => onSort("title")}>{t({ key: "project.title" })}<ChevronsUpDown size={12} aria-hidden="true" /></button>
        </th>
        <th scope="col">{t({ key: "project.client" })}</th>
        <th scope="col">{t({ key: "project.tags" })}</th>
        <th scope="col" aria-sort={options.sort === "start" ? direction : undefined}>
          <button type="button" onClick={() => onSort("start")}>{t({ key: "project.start" })}<ChevronsUpDown size={12} aria-hidden="true" /></button>
        </th>
        <th scope="col">{t({ key: "project.due" })}</th>
        <th scope="col">{t({ key: "project.paid" })}</th>
        <th scope="col"><span className="sr-only">{t({ key: "project.actions" })}</span></th>
      </tr></thead>
      <tbody>{projects.map(renderProject)}</tbody>
    </table>
  </div>;
}
