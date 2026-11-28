import type { Scenario } from "@/features/preview";

export type AutomationInput = { trigger: "proposal-accepted"; action: "schedule-event"; eventTypeId: string; header: string; message: string };
export type ProposalAutomation = AutomationInput & { id: string; proposalId: string; workspaceId: string; clientId: string; projectId: string; createdAt: number; state: "configured-local-only" };
export type AutomationSettings = { reminder: boolean; revision: number; rules: ProposalAutomation[] };
export type AutomationScenario = Scenario | "unavailable-event";
export type AutomationEvent = { id: string; name: string; path: string; available: boolean };

// 기능 : 관찰된 문구를 편집 가능한 목 초기값으로 제공하고 유형 선택은 비워 둔다.
export function initialAutomation(): AutomationInput {
  return { trigger: "proposal-accepted", action: "schedule-event", eventTypeId: "", header: "Schedule an event", message: "Please select a date and time that suits you below." };
}
// 기능 : 목 문자 한도는 UTF-16 길이 대신 Unicode 코드 포인트로 계산한다.
export function automationLength(value: string) { return Array.from(value).length; }
// 기능 : 지원하는 행동과 유형·문구를 검증하며 입력을 자르거나 줄바꿈을 없애지 않는다.
export function automationIssue(input: AutomationInput) {
  if (input.trigger !== "proposal-accepted" || input.action !== "schedule-event") return "This trigger or action is unavailable in this preview.";
  if (!input.eventTypeId) return "Select an event type.";
  if (!input.header.trim() || automationLength(input.header) > 175) return "Enter header text between 1 and 175 characters.";
  if (!input.message.trim() || automationLength(input.message) > 175) return "Enter a message between 1 and 175 characters.";
  return "";
}
