import { createPerksSource } from "@/features/perks";
import { createReferralSource, referralUrl, writeReferralLink } from "@/features/referral";
import { createSubscriptionStore } from "@/features/product-subscription";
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
import { createDashboardStore } from "@/features/dashboard";
import { createPortalStore } from "@/features/client-portal";
import { createNotificationStore } from "./create-notification-store";
import { notificationDraft } from "../model/notification-types";
import { createProfileStore } from "./create-profile-store";
import { createClientModeStore } from "./create-client-mode-store";
// 기능 : 실제 목 지연만 메모리 시계로 진행하고 오류를 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 개인 설정·G76 확인·G77 읽기·G78 가져오기·G79 가입·G80 예약/응답·G81 조회/복사 전후 기존 원본·입금·활동·타이머 ID를 대조한다.
it("preserves connected domains, receipts and running time through settings and account confirmation", async () => {
  const now = () => Date.parse("2024-02-07T00:00:00Z"), s = contractSetup(now);
  const tasks = createTaskStore(s.runtime, s.projects, s.team), time = createTimeStore(s.runtime, s.projects, tasks, s.team, () => 1000), templates = createTemplateStore(s.runtime), services = createServiceStore(s.runtime), scheduling = createSchedulingStore(s.runtime);
  const payments = createInvoicePaymentStore(s.runtime), invoices = createInvoiceStore(s.runtime, s.projects, s.clients, { now, company: s.company, services, auth: s.auth, payments });
  const proposals = createProposalStore(s.runtime, s.clients, s.projects, s.company, s.auth), forms = createFormStore(s.runtime, s.clients, s.projects), ledger = createBookkeepingStore(s.runtime, invoices, s.projects, s.clients), automation = createProposalAutomationStore(s.runtime, proposals, scheduling);
  const dashboard = createDashboardStore(s.runtime, { projects: s.projects, tasks, time, invoices, forms, proposals, contracts: s.store }, now), portal = createPortalStore(s.runtime, s.company);
  const stops = [s.auth, tasks, time, templates, services, scheduling, payments, invoices, proposals, forms, ledger, automation, dashboard, portal].map(store => store.connect());
  try {
    const draft = await finish(invoices.create(s.scope, { ...invoices.initialDraft(s.scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2", issued: "2024-02-06", due: "2024-02-06" }, "g74-invoice", signal()));
    const priced = await finish(invoices.updateDocument(s.scope, draft.id, draft.revision, { ...draft, content: { ...draft.content, tax: "0", discount: "0", items: [{ id: `${draft.id}:item:work`, name: "Work", description: "", quantity: "1", price: "100", unit: "item", service: null }] } }, "content", signal()));
    const paid = await finish(invoices.recordPayment(s.scope, priced.id, priced.revision, { amount: "20", method: "cash", day: "2024-02-06", note: "", notify: false, message: "" }, "receipt", signal()));
    time.start(s.scope, "studio-a:task-initial-chat-2"); const timer = time.getSnapshot().timer;
    // 기능 : 조회만으로 모든 기존 소비 원본의 읽기 snapshot을 수집한다.
    function sources(): Promise<unknown[]> { return Promise.all([dashboard.read(s.scope, signal()), ledger.read(s.scope, signal()), s.clients.read(s.scope, signal()), templates.read(s.scope, signal()), services.read(s.scope, signal()), scheduling.read(s.scope, signal()), payments.read(s.scope, signal())]); }
    const portalBefore = await finish(portal.read(s.scope, signal()));
    const portalSaved = await finish(portal.save(s.scope, { requestId: "portal-header", settingsId: portalBefore.settings.id, revision: portalBefore.settings.revision, patch: { header: new File(["header"], "portal.png", { type: "image/png" }) } }, signal()));
    const before = await finish(sources()); const company = s.company.company(s.scope.workspaceId);
    const profile = createProfileStore(s.runtime, s.auth); const disconnect = profile.connect();
    const notifications = createNotificationStore(s.runtime);
    const authBefore = s.auth.getAccount(s.scope.actorId);
    try {
      const saved = await finish(profile.read(s.scope, signal()));
      await finish(profile.save(s.scope, { requestId: "personal", profileId: saved.id, revision: saved.revision, draft: { firstName: "Changed", lastName: "Person", email: "changed@example.test", title: "Personal", photo: new File(["local"], "personal.png", { type: "image/png" }) } }, signal()));
      const personal = await finish(profile.read(s.scope, signal()));
      const stopNotifications = notifications.connect();
      try { const current = await finish(notifications.read(s.scope, signal())); await finish(notifications.save(s.scope, { requestId: "notifications", settingsId: current.id, revision: current.revision, draft: { ...notificationDraft(current), articles: false, features: false, timerMinutes: "120" } }, signal())); notifications.setDesktop(s.scope, "granted"); await finish(notifications.read(s.scope, signal())); expect(await finish(profile.read(s.scope, signal()))).toEqual(personal); } finally { stopNotifications(); }
      expect(s.auth.getAccount(s.scope.actorId)).toEqual(authBefore);
    } finally { disconnect(); }
    expect((await finish(portal.read(s.scope, signal()))).settings).toEqual(portalSaved);
    expect(await finish(sources())).toEqual(before); expect(s.company.company(s.scope.workspaceId)).toEqual(company); expect(time.getSnapshot().timer).toEqual(timer);
    const timeData = await finish(time.read(s.scope, signal())); expect(timeData.entries.reduce((sum, row) => sum + row.seconds, 0)).toBe(3607); expect(timeData.entries.reduce((sum, row) => sum + row.amountMinor, 0)).toBe(2004);
    expect((await finish(invoices.read(s.scope, signal()))).documents.find(row => row.id === paid.id)).toEqual(paid);
    const income = (await finish(ledger.read(s.scope, signal()))).incomes.filter(row => row.source === "invoice"); expect(income).toHaveLength(1); expect(income[0]?.amountMinor).toBe(2000);
    const modes = createClientModeStore(s.runtime), stopModes = modes.connect();
    try {
      modes.setScenario("read-error"); await expect(finish(modes.read(s.scope, s.scope.actorId, signal()))).rejects.toThrow("Retry the same account");
      expect((await finish(modes.read(s.scope, s.scope.actorId, signal()))).mode).toBe("contractor");
      expect(await finish(sources())).toEqual(before); expect(time.getSnapshot().timer).toEqual(timer);
      expect((await finish(portal.read(s.scope, signal()))).settings).toEqual(portalSaved);
    } finally { stopModes(); }
    const personalBefore = await finish(profile.read(s.scope, signal()));
    const notificationBefore = await finish(notifications.read(s.scope, signal()));
    const request = s.auth.deletion.begin(s.scope); await finish(s.auth.deletion.confirm(s.scope, request, true, signal()));
    expect(s.runtime.getSnapshot().session).toBeNull(); expect(time.getSnapshot().timer).toBeNull();
    s.runtime.setSession("preview-b"); expect(time.getSnapshot().timer).toBeNull();
    s.runtime.setSession("preview-a"); s.scope.revision = s.runtime.getSnapshot().revision;
    expect(s.auth.deletion.read(s.scope)?.requestId).toBe(request.requestId);
    expect(await finish(profile.read(s.scope, signal()))).toEqual(personalBefore);
    expect(await finish(notifications.read(s.scope, signal()))).toEqual(notificationBefore);
    expect(await finish(sources())).toEqual(before); expect(s.company.company(s.scope.workspaceId)).toEqual(company);
    expect((await finish(portal.read(s.scope, signal()))).settings).toEqual(portalSaved);
    expect(time.getSnapshot().timer).toEqual({ ...timer, scope: s.scope });
    expect((await finish(invoices.read(s.scope, signal()))).documents.find(row => row.id === paid.id)).toEqual(paid);

    // 기능 : G78 비용 추가가 기존 도메인·receipt 투영·개인 설정·실행 타이머를 변경하지 않는지 확인한다.
    const allBeforeImport = await finish(sources()), bankBefore = await finish(ledger.readBankStatus(s.scope, signal()));
    const imported = await finish(ledger.importExpenses(s.scope, { fileId: "g78-connected-file", fileName: "memory.csv", text: "Name,Amount,Date\nCSV expense,12.34,2024-02-06", mapping: { Name: "column:0", Amount: "column:1", Date: "column:2", Billable: "", Currency: "" } }, "g78-connected-request", signal()));
    const allAfterImport = await finish(sources());
    expect(allAfterImport.filter((_, index) => index !== 1)).toEqual(allBeforeImport.filter((_, index) => index !== 1));
    const ledgerAfterImport = await finish(ledger.read(s.scope, signal()));
    expect({ ...ledgerAfterImport, expenses: ledgerAfterImport.expenses.filter(row => !imported.expenseIds.includes(row.id)) }).toEqual(allBeforeImport[1]);
    expect(ledgerAfterImport.incomes.filter(row => row.source === "invoice")).toHaveLength(1);
    expect(await finish(ledger.readBankStatus(s.scope, signal()))).toEqual(bankBefore);
    expect(await finish(profile.read(s.scope, signal()))).toEqual(personalBefore);
    expect(await finish(notifications.read(s.scope, signal()))).toEqual(notificationBefore);
    expect((await finish(portal.read(s.scope, signal()))).settings).toEqual(portalSaved);
    expect(s.company.company(s.scope.workspaceId)).toEqual(company); expect(time.getSnapshot().timer).toEqual({ ...timer, scope: s.scope });
    expect((await finish(invoices.read(s.scope, signal()))).documents.find(row => row.id === paid.id)).toEqual(paid);

    // 기능 : 제품 구독 저장·재조회가 CSV 비용·입금·은행·모드·개인 설정에 영향을 주지 않는지 검증한다.
    const subscription = createSubscriptionStore(s.runtime), stopSubscription = subscription.connect();
    try {
      const intent = subscription.begin(s.scope, "monthly", "virtual-valid");
      await finish(subscription.verify(s.scope, intent.id, signal()));
      await finish(subscription.commit(s.scope, intent.id, signal()));
      const subscriptionBefore = await finish(subscription.read(s.scope, signal()));
      expect(subscriptionBefore.receipts).toHaveLength(1);
      const cancellation = subscription.beginCancellation(s.scope, subscriptionBefore.subscription!.id, "inactive-business");
      const scheduled = await finish(subscription.commitCancellation(s.scope, cancellation.id, signal()));
      const feedback = subscription.beginFeedback(s.scope, scheduled.id, "No");
      await finish(subscription.commitFeedback(s.scope, feedback.id, signal()));
      const subscriptionAfter = await finish(subscription.read(s.scope, signal()));
      expect(subscriptionAfter.subscription).toEqual(subscriptionBefore.subscription);
      expect(subscriptionAfter.receipts).toEqual(subscriptionBefore.receipts);
      expect(subscriptionAfter.cancellation?.id).toBe(scheduled.id);
      expect(subscriptionAfter.feedback?.requestId).toBe(feedback.id);
      // 기능 : 추천 재조회·복사만으로 초대·구독·예약·피드백과 연결 도메인을 변경하지 않는다.
      const referral = createReferralSource(s.runtime), teamBefore = s.team.getSnapshot();
      const recommendation = await finish(referral.read(s.scope, signal()));
      const url = referralUrl(recommendation!.code, "http://localhost:5173"), writeText = vi.fn().mockResolvedValue(undefined);
      await writeReferralLink(url, { writeText }); await writeReferralLink(url, { writeText });
      expect(writeText.mock.calls.map(call => call[0])).toEqual([url, url]);
      expect(await finish(referral.read(s.scope, signal()))).toEqual(recommendation);
      // 기능 : G82 공통 혜택과 여섯 CTA 정보 재조회가 추천·해지 예약·기존 도메인을 변경하지 않는다.
      const perks = createPerksSource(s.runtime), catalog = await finish(perks.read(s.scope, signal()));
      expect(catalog.cards).toHaveLength(5); expect(await finish(perks.read(s.scope, signal()))).toEqual(catalog);
      expect(catalog.cards.flatMap(card => [card.cta, ...(card.inlineCta ? [card.inlineCta] : [])])).toHaveLength(6);
      expect(await finish(referral.read(s.scope, signal()))).toEqual(recommendation);
      expect(s.team.getSnapshot()).toEqual(teamBefore);
      expect(await finish(subscription.read(s.scope, signal()))).toEqual(subscriptionAfter);
      expect(await finish(sources())).toEqual(allAfterImport);
      expect(await finish(ledger.readBankStatus(s.scope, signal()))).toEqual(bankBefore);
      expect((await finish(modes.read(s.scope, s.scope.actorId, signal()))).mode).toBe("contractor");
      expect(await finish(profile.read(s.scope, signal()))).toEqual(personalBefore);
      expect(await finish(notifications.read(s.scope, signal()))).toEqual(notificationBefore);
      expect((await finish(portal.read(s.scope, signal()))).settings).toEqual(portalSaved);
      expect(time.getSnapshot().timer).toEqual({ ...timer, scope: s.scope });
      expect((await finish(invoices.read(s.scope, signal()))).documents.find(row => row.id === paid.id)).toEqual(paid);
    } finally { stopSubscription(); }

  } finally { stops.forEach(stop => stop()); }
});
