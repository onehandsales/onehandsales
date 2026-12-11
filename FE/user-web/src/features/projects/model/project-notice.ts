import type { Locale } from "@/lib/i18n/locale";
import { translate, type Message } from "@/lib/i18n/translate";
import { projectStageLabels } from "./project-stage-labels";
import type { ProjectStage } from "./project-types";

export type ProjectNotice = Message | { stage: ProjectStage } | { action: Message; projectName: string };

// 기능 : 열린 프로젝트 안내를 다시 번역하면서 단계와 프로젝트 이름의 원본을 보존한다.
export function formatProjectNotice(locale: Locale, notice: ProjectNotice) {
  if ("stage" in notice) {
    const stage = translate(locale, { key: projectStageLabels[notice.stage] });
    return translate(locale, { key: "project.columnTitle", values: { stage } });
  }
  if ("action" in notice) {
    const action = translate(locale, notice.action);
    return translate(locale, { key: "project.namedAction", values: { action, projectName: notice.projectName } });
  }
  return translate(locale, notice);
}
