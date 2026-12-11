import type { ProjectStage } from "./project-types";

// 의미 : 사용자에게 표시되는 단계 이름과 저장된 프로젝트 단계의 관계다.
export const projectStageLabels = {
  "New Lead": "clientRelated.newLead",
  "Proposal Sent": "clientRelated.proposalSent",
  "Contract Signed": "clientRelated.contractSigned",
  "In Progress": "clientRelated.inProgress",
  "In Review": "clientRelated.inReview",
} as const satisfies Record<ProjectStage, string>;
