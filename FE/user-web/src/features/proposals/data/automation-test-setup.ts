import { contractSetup, contractSignal } from "@/features/contracts/data/contract-test-setup";
import { createSchedulingStore } from "@/features/scheduling";
import { createProposalStore } from "./create-proposal-store";
import { createProposalAutomationStore } from "./create-proposal-automation-store";
import { initialAutomation } from "../model/proposal-automation";
export const automationSignal = contractSignal;
// 기능 : 실제 앱과 같은 제안서·예약 원본 및 고정 시계를 사용하여 규칙 경계를 검증한다.
export async function automationSetup() {
  const base = contractSetup(); const { runtime, clients, projects, company, auth, scope } = base;
  const proposals = createProposalStore(runtime, clients, projects, company, auth, () => 1000);
  const scheduling = createSchedulingStore(runtime, () => 1000);
  const store = createProposalAutomationStore(runtime, proposals, scheduling, () => 1234);
  proposals.connect(); scheduling.connect(); store.connect();
  const proposal = await proposals.create(scope, { templateId: "proposal-template:creative-design", clientId: "studio-a:client-doe", clientName: "", clientEmail: "", projectId: "studio-a:team-project-2", projectName: "" }, "proposal", contractSignal());
  await scheduling.linkCalendar(scope, { provider: "google", accountId: "sample-primary", consent: true }, "link", contractSignal());
  const draft = { ...scheduling.newDraft(scope), name: "Same name", slug: "same-name" };
  const event = await scheduling.createType(scope, draft, "event", contractSignal());
  return { ...base, proposals, scheduling, store, proposal, event, input: { ...initialAutomation(), eventTypeId: event.id } };
}
