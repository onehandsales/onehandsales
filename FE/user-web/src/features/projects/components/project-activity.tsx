import { useLocale } from "@/lib/i18n/use-locale";
import type { Project } from "../model/project-types";

// 기능 : 생성과 기존 프로젝트 활동의 사용자 원문을 그대로 표시한다.
export function ProjectActivity({ project }: { project: Project }) {
  const { t } = useLocale();
  if (!project.recordedOverview) return <p>
    <span aria-hidden="true">◦</span> {t({ key: "projectDetail.activityCreated", values: { actor: project.created.actor, name: project.created.name } })}
    <time>{project.created.at}</time>
  </p>;
  return <ul className="collaboration-activity">
    {project.recordedOverview.activities.map(activity => <li key={activity.id}>
      {t({ key: activity.action === "completed" ? "projectDetail.activityCompleted" : "projectDetail.activityArchived", values: { actor: activity.actor, name: activity.title } })}
      <time>{activity.at}</time>
    </li>)}
  </ul>;
}
