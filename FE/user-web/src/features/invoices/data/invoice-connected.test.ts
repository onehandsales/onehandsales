import { proposalEmailDraft } from "@/features/proposals/model/proposal-delivery";
import { expect, it } from "vitest";
import { automationSetup, automationSignal as signal } from "@/features/proposals/data/automation-test-setup";
import { createTaskStore } from "@/features/tasks";
import { createTemplateStore } from "@/features/task-template";
import { createServiceStore } from "@/features/services";
import { createFormStore } from "@/features/forms";
import { createContractStore } from "@/features/contracts";
import { createTimeStore } from "@/features/time-tracking/data/create-time-store";
import { initialContractBasics } from "@/features/contracts/model/contract-basics";
import { initialContractPayment } from "@/features/contracts/model/contract-payment";
import { createInvoiceStore } from "./create-invoice-store";
import { createInvoicePaymentStore } from "./create-invoice-payment-store";

// 기능 : 청구서 설정·연결·토글 전체 실행 전후 기존 업무 ID·값·수락/보관·서명·응답을 비교한다.
it("G55–G56 preserves all existing domains through settings, connection and card changes", async () => {
  const base = await automationSetup(); const { runtime, scope, clients, projects, team, company, auth, proposals, proposal, scheduling, store: automations } = base;
  const tasks = createTaskStore(runtime, projects, team); const templates = createTemplateStore(runtime); const time = createTimeStore(runtime, projects, tasks, team, () => 2000); const services = createServiceStore(runtime); const forms = createFormStore(runtime, clients, projects, () => 2000); const contracts = createContractStore(runtime, clients, projects, company, auth, () => 2000); const invoices = createInvoiceStore(runtime, projects, clients); const payments = createInvoicePaymentStore(runtime, () => 2000);
  for (const store of [tasks, templates, time, services, forms, contracts, invoices, payments]) store.connect();
  await templates.create(scope, "Retained task template", "template", signal()); await forms.loadSamples(scope, signal()); await automations.create(scope, proposal.id, base.input, "rule", signal());
  const sent = await proposals.send(scope, proposal.id, proposal.revision, proposalEmailDraft(proposal), "send", signal());
  const accepted = await proposals.accept(scope, proposal.id, sent.revision, [sent.packages[0]!.id], "accept", signal()); await proposals.archive(scope, accepted.id, accepted.revision, "archive", signal());
  const contractData = await contracts.read(scope, signal()); const basics = { ...initialContractBasics(contractData, "studio-a:team-project-2"), templateId: "contract-template:design", region: "CA", businessType: "corporation", scopeText: "Retained scope" }; const contract = await contracts.create(scope, basics, { ...initialContractPayment(), deposit: "0" }, "contract", signal()); await contracts.sign(scope, contract.id, contract.revision, "Local author", "sign", signal());
  // 기능 : 저장소별 비동기 조회를 독립 병렬로 수행하여 전체 불변 snapshot을 만든다.
  async function snapshot() { return Promise.all([clients.read(scope, signal()), projects.read(scope, signal()), tasks.read(scope, signal()), templates.read(scope, signal()), time.read(scope, signal()), services.read(scope, signal()), proposals.read(scope, signal()), contracts.read(scope, signal()), forms.read(scope, signal()), scheduling.read(scope, signal()), automations.read(scope, proposal.id, signal())]); }
  const before = await snapshot(); const entries = projects.current(scope, "studio-a:team-project-2")!.timeEntries; expect(entries.map(row => [row.id, row.seconds, row.rateMinor, row.amountMinor])).toEqual([["studio-a:project-time-1", 7, 2000, 4], ["studio-a:project-time-2", 3600, 2000, 2000]]);
  const initial = await invoices.read(scope, signal()); await invoices.saveDefaults(scope, { ...initial.defaults, values: { ...initial.defaults.values, taxRate: "5", lateFee: "10", clientPaysFees: true } }, "defaults", signal()); await invoices.savePresentation(scope, { ...initial.presentation, values: { ...initial.presentation.values, layout: "Foundation", tipping: true, partialPayments: true, preciseRate: true } }, "presentation", signal());
  await payments.begin(scope, "connect", "stripe-demo-a", signal()); await payments.verify(scope, "connect", "bonsai", "123456", signal()); await payments.verify(scope, "connect", "stripe", "654321", signal()); const linked = await payments.complete(scope, "connect", signal()); const off = await payments.toggle(scope, linked.id, linked.revision, false, "off", signal()); await payments.toggle(scope, off.id, off.revision, true, "on", signal());
  expect(await snapshot()).toEqual(before); expect((await invoices.read(scope, signal())).invoices).toEqual(initial.invoices); expect(proposals.current(scope, proposal.id)).toMatchObject({ status: "Accepted", archivedAt: 1000 }); expect(contracts.current(scope, contract.id)).toMatchObject({ status: "Finalized", sentAt: null, customerSignature: null });
});
