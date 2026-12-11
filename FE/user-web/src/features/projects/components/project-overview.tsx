import type { ProjectNotice } from "../model/project-notice";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { TimeEntryLink } from "@/features/time-tracking/components/time-entry-link";
import { projectDuration, projectBillingSummary } from "../model/project-settings";
import type { ProjectView } from "../model/project-types";
import { ProjectActivity } from "./project-activity";

// 기능 : 프로젝트 개요에서 할 일과 문서를 먼저 보여주고 최근 활동과 업무 요약을 같은 프로젝트에 연결한다.
export function ProjectOverview({ project, onUnavailable, taskSummary, documents, invoiceSummary, expenseSummary, activity }: { project: ProjectView; onUnavailable: (notice: ProjectNotice) => void; taskSummary?: ReactNode; documents?: ReactNode; activity?: ReactNode; invoiceSummary?: ReactNode; expenseSummary?: ReactNode }) {
  const { t } = useLocale();
  const unbilled = projectBillingSummary(project, "unbilled");
  const billed = projectBillingSummary(project, "billed");
  return <div className="project-overview-grid">
    <div className="project-work-sections">
      {taskSummary}
      {documents}
      <section className="project-activity">
        <div className="client-panel-title">
          <h2>{t({ key: "projectDetail.activity" })}</h2>
          <button className="client-pill" onClick={() => onUnavailable({ key: "projectDetail.sendEmail" })}>{t({ key: "projectDetail.sendEmail" })}</button>
        </div>
        {activity ?? <ProjectActivity project={project} />}
        <button className="client-text-action" onClick={() => onUnavailable({ key: "projectDetail.forwarding" })}>{t({ key: "projectDetail.forwarding" })}</button>
      </section>
    </div>
    <aside className="project-overview-summary">
      <div className="project-financial-grid">{invoiceSummary}{expenseSummary}</div>
      <section className="project-summary-box project-time">
        <div>
          <h3>{t({ key: "projectDetail.time" })}</h3>
          <TimeEntryLink projectId={project.id} className="client-round" label={t({ key: "projectDetail.addTime" })}><Plus aria-hidden="true" /></TimeEntryLink>
        </div>
        <p>{t({ key: "projectDetail.unbilledHours" })}<strong>{projectDuration((project.recordedOverview?.unbilledSeconds ?? 0) + unbilled.seconds)}</strong></p>
        <p>{t({ key: "projectDetail.billedHours" })}<strong className="project-green">{projectDuration((project.recordedOverview?.billedSeconds ?? 0) + billed.seconds)}</strong></p>
      </section>
      <section className="project-notes">
        <div className="client-panel-title">
          <h2>{t({ key: "projectDetail.notes" })}</h2>
          <button className="client-pill" onClick={() => onUnavailable({ key: "projectDetail.notes" })}>{t({ key: "project.edit" })}</button>
        </div>
        <div className="project-empty">{t({ key: "projectDetail.notesHint" })}</div>
      </section>
    </aside>
  </div>;
}
