import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { contractSetup, contractSignal as signal } from "@/features/contracts/data/contract-test-setup";
import { createTaskStore } from "@/features/tasks";
import { createTimeStore } from "@/features/time-tracking";
import { createTemplateStore } from "@/features/task-template";
import { createServiceStore } from "@/features/services";
import { createProposalStore, createProposalAutomationStore } from "@/features/proposals";
import { createFormStore } from "@/features/forms";
import { createSchedulingStore } from "@/features/scheduling";
import { createInvoiceStore, createInvoicePaymentStore } from "@/features/invoices";
import { createBookkeepingStore } from "@/features/bookkeeping";
import { emptyExpenseFilters } from "@/features/bookkeeping/model/expense-filters";
import { createDashboardStore } from "@/features/dashboard";
import { createPortalStore } from "./create-portal-store";
// 기능 : 실제 목 지연만 메모리 시계로 진행하고 오류를 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 포털 변경·재조회 전후 기존 ID·원시 값·receipt 투영·활동·실행 타이머를 같은 저장소로 대조한다.
it("does not mutate connected domains, invoice receipts, ledger or running time", async () => {
  const now = () => Date.parse("2024-02-07T00:00:00Z"), s = contractSetup(now);
  const tasks = createTaskStore(s.runtime, s.projects, s.team), time = createTimeStore(s.runtime, s.projects, tasks, s.team, () => 1000), templates = createTemplateStore(s.runtime), services = createServiceStore(s.runtime), scheduling = createSchedulingStore(s.runtime);
  const payments = createInvoicePaymentStore(s.runtime), invoices = createInvoiceStore(s.runtime, s.projects, s.clients, { now, company: s.company, services, auth: s.auth, payments });
  const proposals = createProposalStore(s.runtime, s.clients, s.projects, s.company, s.auth), forms = createFormStore(s.runtime, s.clients, s.projects), ledger = createBookkeepingStore(s.runtime, invoices, s.projects, s.clients), automation = createProposalAutomationStore(s.runtime, proposals, scheduling);
  const dashboard = createDashboardStore(s.runtime, { projects: s.projects, tasks, time, invoices, forms, proposals, contracts: s.store }, now), portal = createPortalStore(s.runtime, s.company);
  const stops = [tasks, time, templates, services, scheduling, payments, invoices, proposals, forms, ledger, automation, dashboard, portal].map(store => store.connect());
  try {
    const draft = await finish(invoices.create(s.scope, { ...invoices.initialDraft(s.scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2", issued: "2024-02-06", due: "2024-02-06" }, "g73-invoice", signal()));
    const priced = await finish(invoices.updateDocument(s.scope, draft.id, draft.revision, { ...draft, content: { ...draft.content, tax: "0", discount: "0", items: [{ id: `${draft.id}:item:work`, name: "Work", description: "", quantity: "1", price: "100", unit: "item", service: null }] } }, "content", signal()));
    const paid = await finish(invoices.recordPayment(s.scope, priced.id, priced.revision, { amount: "20", method: "cash", day: "2024-02-06", note: "", notify: false, message: "" }, "receipt", signal()));
    time.start(s.scope); const timer = time.getSnapshot().timer;
    // 기능 : 조회만으로 모든 기존 소비 원본의 읽기 snapshot을 수집한다.
    function sources(): Promise<unknown[]> { return Promise.all([dashboard.read(s.scope, signal()), ledger.read(s.scope, signal()), s.clients.read(s.scope, signal()), templates.read(s.scope, signal()), services.read(s.scope, signal()), scheduling.read(s.scope, signal()), payments.read(s.scope, signal()), invoices.read(s.scope, signal()), ledger.readBankStatus(s.scope, signal()), s.projects.read(s.scope, signal()), s.team.read(s.scope, signal()), tasks.read(s.scope, signal()), s.store.read(s.scope, signal()), proposals.read(s.scope, signal()), forms.read(s.scope, signal())]); }
    const prepared = await finish(ledger.prepareExpenseExport(s.scope, emptyExpenseFilters, "portal-preserved-export", signal()));
    const documentBrand = s.company.snapshotDocumentBranding(s.scope);
    const before = await finish(sources()); const company = s.company.company(s.scope.workspaceId);
    const saved = await finish(portal.save(s.scope, { requestId: "enable", settingsId: "studio-a:portal-settings", revision: 0, patch: { enabled: true } }, signal()));
    await finish(portal.read(s.scope, signal()));
    const disabled = await finish(portal.save(s.scope, { requestId: "disable", settingsId: saved.id, revision: saved.revision, patch: { enabled: false } }, signal()));
    const file = new File(["local-header"], "portal.png", { type: "image/png" });
    const header = await finish(portal.save(s.scope, { requestId: "header", settingsId: saved.id, revision: disabled.revision, patch: { header: file } }, signal()));
    const branded = await finish(portal.save(s.scope, { requestId: "brand", settingsId: saved.id, revision: header.revision, patch: { bonsaiBranding: false } }, signal()));
    expect((await finish(portal.read(s.scope, signal()))).settings).toEqual(branded); expect(branded.header?.id).toBe(header.header?.id); expect(branded.header?.file).toBe(file);
    expect(await finish(ledger.readExpenseExport(s.scope, "portal-preserved-export", signal()))).toEqual(prepared);
    expect(s.company.snapshotDocumentBranding(s.scope)).toEqual(documentBrand);
    expect(await finish(sources())).toEqual(before); expect(s.company.company(s.scope.workspaceId)).toEqual(company); expect(time.getSnapshot().timer).toEqual(timer);
    const timeData = await finish(time.read(s.scope, signal())); expect(timeData.entries.reduce((sum, row) => sum + row.seconds, 0)).toBe(3607); expect(timeData.entries.reduce((sum, row) => sum + row.amountMinor, 0)).toBe(2004);
    expect((await finish(invoices.read(s.scope, signal()))).documents.find(row => row.id === paid.id)).toEqual(paid);
    const income = (await finish(ledger.read(s.scope, signal()))).incomes.filter(row => row.source === "invoice"); expect(income).toHaveLength(1); expect(income[0]?.amountMinor).toBe(2000);
  } finally { stops.forEach(stop => stop()); }
});
