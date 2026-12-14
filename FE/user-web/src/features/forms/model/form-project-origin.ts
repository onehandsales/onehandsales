import { readProjectDocumentOrigin } from "@/features/projects/data-access";
import type { PreviewScope } from "@/features/preview";
import type { FormsData } from "./form-types";

// 기능 : 현재 범위에서 실제 공유 또는 응답이 연결된 프로젝트만 해당 폼의 조회·복귀 원점으로 선택한다.
export function readFormProjectOrigin(state: unknown, scope: PreviewScope, formId: string, data: FormsData | undefined) {
  if (!state || typeof state !== "object" || !("projectDocumentOrigin" in state)) return null;
  const candidate = state.projectDocumentOrigin;
  if (!candidate || typeof candidate !== "object" || !("projectId" in candidate) || typeof candidate.projectId !== "string") return null;
  const { projectId } = candidate;
  const related = data && [data.shares, data.responses].some(rows => rows.some(row => row.formId === formId && row.projectId === projectId));
  return related ? readProjectDocumentOrigin(state, scope, projectId) : null;
}
