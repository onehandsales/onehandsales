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
import { createDashboardStore } from "@/features/dashboard";
import { createPortalStore } from "@/features/client-portal";
import { createProfileStore } from "@/features/account-settings/data/create-profile-store";
import { createNotificationStore } from "@/features/account-settings/data/create-notification-store";
import { createBookkeepingStore } from "@/features/bookkeeping";
import { createSubscriptionStore } from "./create-subscription-store";
import { emptyExpenseFilters } from "@/features/bookkeeping/model/expense-filters";
// 기능 : 목 지연만 메모리 시계로 진행하고 거부된 Promise도 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 기존 원본을 메모리에 준비한 뒤 G79 가입과 G80 예약/응답만 실행하여 다른 업무 보존을 확인한다.
it("G79 and G80 preserve all connected source snapshots and receipt income", async () => {
  const now = () => Date.parse("2024-02-07T00:00:00Z"), s = contractSetup(now);
  const tasks = createTaskStore(s.runtime, s.projects, s.team), time = createTimeStore(s.runtime, s.projects, tasks, s.team, () => 1000), templates = createTemplateStore(s.runtime), services = createServiceStore(s.runtime), scheduling = createSchedulingStore(s.runtime);
  const payments = createInvoicePaymentStore(s.runtime), invoices = createInvoiceStore(s.runtime, s.projects, s.clients, { now, company: s.company, services, auth: s.auth, payments });
  const proposals = createProposalStore(s.runtime, s.clients, s.projects, s.company, s.auth), forms = createFormStore(s.runtime, s.clients, s.projects), ledger = createBookkeepingStore(s.runtime, invoices, s.projects, s.clients), automation = createProposalAutomationStore(s.runtime, proposals, scheduling);
  const dashboard = createDashboardStore(s.runtime, { projects: s.projects, tasks, time, invoices, forms, proposals, contracts: s.store }, now), portal = createPortalStore(s.runtime, s.company), profile = createProfileStore(s.runtime, s.auth), notifications = createNotificationStore(s.runtime);
  const stops = [s.auth, tasks, time, templates, services, scheduling, payments, invoices, proposals, forms, ledger, automation, dashboard, portal, profile, notifications].map(store => store.connect());
  try {
    // 이유 : 입금·사진·헤더·타이머는 구독 검사 전의 메모리 준비이며 제품 거래나 외부 실행이 아니다.
    const draft = await finish(invoices.create(s.scope, { ...invoices.initialDraft(s.scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2", issued: "2024-02-06", due: "2024-02-06" }, "existing-invoice", signal()));
    const priced = await finish(invoices.updateDocument(s.scope, draft.id, draft.revision, { ...draft, content: { ...draft.content, tax: "0", discount: "0", items: [{ id: `${draft.id}:item:work`, name: "Work", description: "", quantity: "1", price: "100", unit: "item", service: null }] } }, "existing-content", signal()));
    await finish(invoices.recordPayment(s.scope, priced.id, priced.revision, { amount: "20", method: "cash", day: "2024-02-06", note: "", notify: false, message: "" }, "existing-receipt", signal()));
    const initial = await finish(profile.read(s.scope, signal()));
    await finish(profile.save(s.scope, { requestId: "existing-photo", profileId: initial.id, revision: initial.revision, draft: { firstName: "Stored", lastName: "Person", email: "stored@example.test", title: "Personal", photo: new File(["local"], "personal.png", { type: "image/png" }) } }, signal()));
    const settings = await finish(portal.read(s.scope, signal()));
    await finish(portal.save(s.scope, { requestId: "existing-header", settingsId: settings.settings.id, revision: settings.settings.revision, patch: { header: new File(["header"], "portal.png", { type: "image/png" }) } }, signal()));
    time.start(s.scope, "studio-a:task-initial-chat-2"); const timer = time.getSnapshot().timer;
    // 기능 : 제품 구독이 소유하지 않는 원본·연결·개인 설정을 실제 공개 조회로 수집한다.
    function sources() { return Promise.all([dashboard.read(s.scope, signal()), s.clients.read(s.scope, signal()), s.projects.read(s.scope, signal()), s.team.read(s.scope, signal()), tasks.read(s.scope, signal()), templates.read(s.scope, signal()), services.read(s.scope, signal()), scheduling.read(s.scope, signal()), payments.read(s.scope, signal()), invoices.read(s.scope, signal()), ledger.readBankStatus(s.scope, signal()), s.store.read(s.scope, signal()), proposals.read(s.scope, signal()), forms.read(s.scope, signal()), profile.read(s.scope, signal()), notifications.read(s.scope, signal()), portal.read(s.scope, signal()), time.read(s.scope, signal())]); }
    const before = await finish(sources()), ledgerBefore = await finish(ledger.read(s.scope, signal())), company = s.company.company(s.scope.workspaceId), brand = s.company.snapshotDocumentBranding(s.scope), identity = s.auth.getAccount(s.scope.actorId);
    const prepared = await finish(ledger.prepareExpenseExport(s.scope, emptyExpenseFilters, "before-subscription", signal()));
    const subscription = createSubscriptionStore(s.runtime), disconnect = subscription.connect();
    try {
      const first = subscription.begin(s.scope, "yearly", "virtual-valid");
      await finish(subscription.verify(s.scope, first.id, signal()));
      const saved = await finish(subscription.commit(s.scope, first.id, signal()));
      const original = await finish(subscription.read(s.scope, signal()));
      expect(original.receipts).toHaveLength(1); expect(original.subscription?.id).toBe(saved.id);
      const cancel = subscription.beginCancellation(s.scope, saved.id, "inactive-business");
      const scheduled = await finish(subscription.commitCancellation(s.scope, cancel.id, signal()));
      const response = subscription.beginFeedback(s.scope, scheduled.id, "No\n한글🙂");
      const feedback = await finish(subscription.commitFeedback(s.scope, response.id, signal()));
      const result = await finish(subscription.read(s.scope, signal()));
      expect(result.subscription).toEqual(original.subscription); expect(result.receipts).toEqual(original.receipts);
      expect(result.cancellation?.endsAt).toBe(saved.periodEnd); expect(result.feedback?.id).toBe(feedback.id);
      expect(await finish(subscription.commit(s.scope, first.id, signal()))).toEqual(saved);
      expect(await finish(subscription.commitCancellation(s.scope, cancel.id, signal()))).toEqual(scheduled);
      expect(await finish(subscription.commitFeedback(s.scope, response.id, signal()))).toEqual(feedback);
      expect(await finish(subscription.read(s.scope, signal()))).toEqual(result);
    } finally { disconnect(); }
    expect(await finish(ledger.read(s.scope, signal()))).toEqual(ledgerBefore);
    expect(ledgerBefore.incomes.filter(row => row.source === "invoice").map(row => row.amountMinor)).toEqual([2000]);
    expect(await finish(ledger.readExpenseExport(s.scope, "before-subscription", signal()))).toEqual(prepared);
    expect(await finish(sources())).toEqual(before); expect(time.getSnapshot().timer).toEqual(timer);
    expect(s.company.company(s.scope.workspaceId)).toEqual(company); expect(s.company.snapshotDocumentBranding(s.scope)).toEqual(brand); expect(s.auth.getAccount(s.scope.actorId)).toEqual(identity);
    const savedTime = await finish(time.read(s.scope, signal())); expect(savedTime.entries.reduce((sum, row) => sum + row.seconds, 0)).toBe(3607); expect(savedTime.entries.reduce((sum, row) => sum + row.amountMinor, 0)).toBe(2004);
  } finally { stops.forEach(stop => stop()); }
});
