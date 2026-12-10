import { describe, expect, it } from "vitest";
import { contractSetup, contractSignal as signal } from "@/features/contracts/data/contract-test-setup";
import { createTaskStore } from "@/features/tasks";
import { createTimeStore } from "@/features/time-tracking";
import { createInvoiceStore } from "@/features/invoices";
import { createProposalStore } from "@/features/proposals";
import { createFormStore } from "@/features/forms";
import { createBookkeepingStore } from "@/features/bookkeeping";
import { createDashboardStore } from "./create-dashboard-store";
import { dashboardActivities, dashboardFinance, dashboardSixMonths, dashboardTimeline, dashboardTimestamp } from "../model/dashboard-values";
import { initialIncome } from "@/features/bookkeeping/model/income-values";
import { emptyExpenseFilters } from "@/features/bookkeeping/model/expense-filters";
import { ledgerScope } from "@/test/bookkeeping";
import { dashboardRangeValid } from "../model/dashboard-period";
import { dashboardTime } from "../model/dashboard-time";
import { initialContractBasics } from "@/features/contracts/model/contract-basics";
import { initialContractPayment } from "@/features/contracts/model/contract-payment";
import { proposalEmailDraft } from "@/features/proposals/model/proposal-delivery";

// 기능 : 같은 업무 공급자·시계로 대시보드 읽기와 실제 저장 연결을 검증한다.
function setup() {
  const now = () => Date.parse("2024-02-07T00:00:00Z"), s = contractSetup(now);
  const tasks = createTaskStore(s.runtime, s.projects, s.team), time = createTimeStore(s.runtime, s.projects, tasks, s.team, () => 1000);
  const invoices = createInvoiceStore(s.runtime, s.projects, s.clients, { now }), forms = createFormStore(s.runtime, s.clients, s.projects), proposals = createProposalStore(s.runtime, s.clients, s.projects, s.company, s.auth);
  const ledger = createBookkeepingStore(s.runtime, invoices, s.projects, s.clients);
  const store = createDashboardStore(s.runtime, { projects: s.projects, tasks, time, invoices, forms, proposals, contracts: s.store }, now);
  const stops = [tasks, time, invoices, forms, proposals, ledger, store].map(source => source.connect());
  return { ...s, contracts: s.store, store, tasks, time, invoices, forms, proposals, ledger, disconnect: () => stops.forEach(stop => stop()) };
}
describe("G72 shared projections", () => {
  it("preserves source time, stable event IDs, independent section failure and current access", async () => {
    const s = setup(), before = await s.projects.read(s.scope, signal()), first = await s.store.read(s.scope, signal());
    const summary = dashboardTime(first.time!.entries, "2024-02-06", "2024-02-07");
    expect(summary.ids).toHaveLength(2); expect(summary.unbilled).toMatchObject({ seconds: 3607, amountMinor: 2004 });
    const task = (await s.tasks.read(s.scope, signal()))[0]!;
    await s.tasks.complete(s.scope, task.id, task.revision, true, signal());
    const second = await s.store.read(s.scope, signal()), events = dashboardActivities(second);
    expect(events.some(row => row.id.startsWith(`task:${task.id}:`) && row.actorId === s.scope.actorId)).toBe(true);
    expect(dashboardActivities(await s.store.read(s.scope, signal()))).toEqual(events);
    expect(await s.projects.read(s.scope, signal())).toEqual(before);
    s.forms.setScenario("read-error"); const failed = await s.store.read(s.scope, signal()); expect(failed.forms).toBeNull(); expect(failed.projects).toEqual(second.projects); expect(failed.errors.some(row => row.source === "Forms")).toBe(true);
    expect((await s.store.read(s.scope, signal())).forms).not.toBeNull();
    s.forms.setScenario("denied"); expect((await s.store.read(s.scope, signal())).forms).toBeNull();
    const pending = s.store.read(s.scope, signal()); const rejected = expect(pending).rejects.toMatchObject({ name: "AbortError" }); s.runtime.setWorkspace("studio-a-two"); await rejected; s.disconnect();
  });
  it("uses two receipts once, keeps remaining balance separate and does not mutate on timeline reads", async () => {
    const s = setup(); const created = await s.invoices.create(s.scope, { ...s.invoices.initialDraft(s.scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2", issued: "2024-02-06", due: "2024-02-06" }, "create", signal());
    const invoice = await s.invoices.updateDocument(s.scope, created.id, created.revision, { ...created, content: { ...created.content, tax: "0", discount: "0", items: [{ id: `${created.id}:item:work`, name: "Work", description: "", quantity: "1", price: "100", unit: "item", service: null }] } }, "content", signal());
    const payment = { amount: "20", method: "cash" as const, day: "2024-02-06", note: "", notify: false, message: "" };
    const partial = await s.invoices.recordPayment(s.scope, invoice.id, invoice.revision, payment, "first", signal());
    await s.invoices.recordPayment(s.scope, invoice.id, partial.revision, payment, "second", signal());
    const data = await s.store.read(s.scope, signal()), ledger = await s.ledger.read(s.scope, signal()), period = { from: "2024-02-06", to: "2024-02-06", currency: "USD" as const };
    const result = dashboardFinance(data.invoices!, ledger, period, s.store.now()); expect(result.paid).toBe(4000); const sentData = structuredClone(data.invoices!); sentData.documents[0]!.status = "Sent";
    expect(dashboardFinance(sentData, ledger, period, s.store.now())).toMatchObject({ overdue: 6000, outstanding: 0, paid: 4000 });
    expect(dashboardFinance(sentData, ledger, period, Date.parse("2024-02-06T23:59:59Z"))).toMatchObject({ overdue: 0, outstanding: 6000 }); expect(result.incomeIds.filter(id => id.includes("receipt"))).toHaveLength(2);
    expect(dashboardFinance(data.invoices!, ledger, { ...period, from: "2024-02-07", to: "2024-02-07" }, s.store.now()).paid).toBe(0);
    expect(dashboardFinance(data.invoices!, ledger, { ...period, currency: "EUR" }, s.store.now()).paid).toBe(0);
    const row = dashboardTimeline(data).find(row => row.id === `invoice:${invoice.id}`)!; expect(row).toMatchObject({ day: "2024-02-06", dateLabel: "Issued", path: `/app/invoices/${encodeURIComponent(invoice.id)}` });
    expect(await s.store.read(s.scope, signal())).toEqual(data); expect(await s.invoices.read(s.scope, signal())).toEqual(data.invoices); s.disconnect();
  });
  it("keeps duplicate text events distinct and uses inclusive leap-day/month boundaries", async () => {
    const s = setup(), data = await s.store.read(s.scope, signal()), task = data.tasks![0]!;
    task.activities = ["one", "two"].map(id => ({ id, kind: "status", actorId: "actor", actorName: "Actor", at: "2024-02-29T23:59:59Z", taskTitle: "Same", status: "Done", statusName: "Done" }));
    const events = dashboardActivities(data).filter(row => row.id.startsWith(`task:${task.id}:`)); expect(events).toHaveLength(2); expect(new Set(events.map(row => row.id)).size).toBe(2);
    expect(dashboardTimestamp("Feb 6, 2024, 3:15:44 AM")).toBe(Date.parse("2024-02-06T03:15:44Z"));
    expect(dashboardSixMonths(Date.parse("2024-03-31T23:30:00Z"))).toEqual({ from: "2023-10-01", to: "2024-03-31" });
    const entry = data.time!.entries[0]!; const rows = [{ ...entry, day: "2024-02-29", seconds: 7, amountMinor: 4 }, { ...entry, id: "outside", day: "2024-03-01", seconds: 3600, amountMinor: 2000 }];
    expect(dashboardTime(rows, "2024-02-29", "2024-02-29")).toMatchObject({ unbilled: { seconds: 7, amountMinor: 4 }, ids: [entry.id] }); s.disconnect();
  });
  it("connects contract signatures, proposal delivery/acceptance/archive and response IDs without replaying actions", async () => {
    const s = setup(), contractData = await s.contracts.read(s.scope, signal());
    const contract = await s.contracts.create(s.scope, { ...initialContractBasics(contractData, "studio-a:team-project-2"), templateId: "contract-template:design", region: "CA", businessType: "corporation", scopeText: "Dashboard test" }, { ...initialContractPayment(), deposit: "0" }, "contract", signal());
    const signed = await s.contracts.sign(s.scope, contract.id, contract.revision, "Local author", "sign", signal());
    const proposal = await s.proposals.create(s.scope, { templateId: "proposal-template:creative-design", clientId: "studio-a:client-doe", clientName: "", clientEmail: "", projectId: "studio-a:team-project-2", projectName: "" }, "proposal", signal());
    const sent = await s.proposals.send(s.scope, proposal.id, proposal.revision, proposalEmailDraft(proposal), "send", signal());
    const accepted = await s.proposals.accept(s.scope, sent.id, sent.revision, [sent.packages[0]!.id], "accept", signal());
    const archived = await s.proposals.archive(s.scope, accepted.id, accepted.revision, "archive", signal());
    await s.forms.loadSamples(s.scope, signal());
    const data = await s.store.read(s.scope, signal()), events = dashboardActivities(data);
    expect(events.find(row => row.id === `contract:${contract.id}:${signed.signature!.id}`)).toMatchObject({ targetKind: "Contract", targetId: contract.id, actorId: s.scope.actorId });
    const deliveries = events.filter(row => row.targetKind === "Proposal" && row.email); expect(deliveries).toHaveLength(1); expect(deliveries[0]).toMatchObject({ targetId: proposal.id, path: null, email: { to: sent.deliveries[0]!.to } });
    const responses = events.filter(row => row.targetKind === "FormResponse"); expect(responses.map(row => row.targetId).sort()).toEqual(data.forms!.responses.map(row => row.id).sort());
    expect(dashboardTimeline(data).some(row => row.id === `proposal:${proposal.id}`)).toBe(false);
    expect(dashboardActivities(await s.store.read(s.scope, signal()))).toEqual(events);
    expect(s.contracts.current(s.scope, contract.id)).toEqual(signed); expect(s.proposals.current(s.scope, proposal.id)).toEqual(archived); expect(signed.sentAt).toBeNull(); expect(signed.customerSignature).toBeNull(); s.disconnect();
  });
});

// 기능 : UTC 기간의 양끝·지원 연도·윤년·최대 일수 계약을 독립 경계값으로 확인한다.
it("G72 accepts inclusive 366 days and rejects invalid calendar boundaries", () => {
  expect(dashboardRangeValid({ from: "2024-01-01", to: "2024-12-31" })).toBe(true);
  expect(dashboardRangeValid({ from: "2024-01-01", to: "2025-01-01" })).toBe(false);
  expect(dashboardRangeValid({ from: "2024-02-29", to: "2024-03-01" })).toBe(true);
  expect(dashboardRangeValid({ from: "2023-02-29", to: "2023-03-01" })).toBe(false);
  expect(dashboardRangeValid({ from: "1899-12-31", to: "1900-01-01" })).toBe(false);
  expect(dashboardRangeValid({ from: "2100-12-31", to: "2100-12-31" })).toBe(true);
  expect(dashboardRangeValid({ from: "2100-12-31", to: "2101-01-01" })).toBe(false);
});

// 기능 : 요약 읽기·수기 실패/재시도/삭제·개인 옵션·CSV·타이머와 세션/Reset의 실제 연결을 검토한다.
it("G72 final preserves source data and prepared exports across dashboard reads, sessions and Reset", async () => {
  const s = setup(), period = { from: "2024-01-01", to: "2024-02-06", currency: "USD" as const }, before = await s.store.read(s.scope, signal());
  const prepared = await s.ledger.prepareExpenseExport(s.scope, { ...emptyExpenseFilters, ...period }, "g72-before", signal());
  s.time.start(s.scope, "studio-a:task-initial-chat-1"); const timer = s.time.getSnapshot().timer;
  const draft = { ...initialIncome(Date.parse("2024-02-06T00:00:00Z")), name: "G72 local income", amount: "12.34" };
  s.ledger.setScenario("write-error"); await expect(s.ledger.createIncome(s.scope, draft, "g72-income", signal())).rejects.toThrow();
  const income = await s.ledger.createIncome(s.scope, draft, "g72-income", signal());
  expect((await s.ledger.createIncome(s.scope, draft, "g72-income", signal())).id).toBe(income.id);
  const ledger = await s.ledger.read(s.scope, signal()), data = await s.store.read(s.scope, signal());
  expect(dashboardFinance(data.invoices!, ledger, period, s.store.now()).other).toBe(11234);
  expect(data.time!.entries).toEqual(before.time!.entries); expect(data.projects).toEqual(before.projects); expect(data.invoices).toEqual(before.invoices); expect(s.time.getSnapshot().timer).toEqual(timer);
  expect(dashboardActivities(data)).toEqual(dashboardActivities(before));
  await s.ledger.setIncludePersonal(s.scope, false, "g72-personal", signal()); await s.ledger.deleteIncome(s.scope, income.id, "g72-delete", signal());
  expect(await s.ledger.readExpenseExport(s.scope, "g72-before", signal())).toEqual(prepared);
  expect(dashboardFinance(data.invoices!, await s.ledger.read(s.scope, signal()), period, s.store.now()).other).toBe(10000);
  s.runtime.setSession(null); expect(s.time.getSnapshot().timer).toBeNull(); s.runtime.setSession("preview-a");
  const returned = ledgerScope(s.runtime); expect((await s.store.read(returned, signal())).projects).toEqual(before.projects); await expect(s.ledger.readExpenseExport(returned, "g72-before", signal())).rejects.toThrow();
  s.runtime.setWorkspace("studio-a-two"); const other = await s.store.read(ledgerScope(s.runtime), signal()); expect(other.projects!.every(row => row.workspaceId === "studio-a-two")).toBe(true);
  await expect(s.ledger.readExpenseExport(ledgerScope(s.runtime), "g72-before", signal())).rejects.toThrow();
  s.runtime.reset(); s.runtime.setSession("preview-a"); const reset = ledgerScope(s.runtime); expect((await s.store.read(reset, signal())).time!.entries).toEqual(before.time!.entries); await expect(s.ledger.readExpenseExport(reset, "g72-before", signal())).rejects.toThrow(); s.disconnect();
});

// 기능 : 같은 폼의 서로 다른 프로젝트 발송은 사건 ID별로 분리하며 전역 활동은 모두 보존한다.
it("review-20261210: isolates project activity by each share instead of the shared form", async () => {
  const s = setup(); try {
    const form = await s.forms.create(s.scope, null, "review-form", signal());
    await s.forms.publishForm(s.scope, form.id, form.revision, form.settingsRevision, "review-publish", signal());
    const choices = await s.forms.shareChoices(s.scope, signal());
    const sent = [];
    for (const projectId of ["studio-a:team-project-1", "studio-a:team-project-2"]) {
      const project = choices.projects.find(row => row.id === projectId)!, client = choices.clients.clients.find(row => row.id === project.clientId)!;
      sent.push(await s.forms.sendForm(s.scope, form.id, { clientId: client.id, projectId, contactId: client.contactIds[0]!, message: projectId }, projectId, signal()));
    }
    const data = await s.store.read(s.scope, signal());
    for (const share of sent) {
      const events = dashboardActivities(data, share.projectId).filter(row => row.targetId === form.id);
      expect(events.map(row => row.id)).toEqual([`share:${share.id}`]); expect(events[0]?.email?.message).toBe(share.projectId);
    }
    expect(dashboardActivities(data).filter(row => row.targetId === form.id)).toHaveLength(3);
  } finally { s.disconnect(); }
});
