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
import { emptyExpenseFilters } from "@/features/bookkeeping/model/expense-filters";
import { initialContractBasics } from "@/features/contracts/model/contract-basics";
import { initialContractPayment } from "@/features/contracts/model/contract-payment";
import { createBookkeepingStore } from "@/features/bookkeeping";
import { createDashboardStore } from "@/features/dashboard";
import { createPortalStore } from "@/features/client-portal";
import { createNotificationStore } from "./create-notification-store";
import { notificationDraft } from "../model/notification-types";
import { createClientModeStore } from "./create-client-mode-store";
import { createProfileStore } from "./create-profile-store";
// 기능 : 실제 목 지연만 메모리 시계로 진행하고 오류를 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 기존 원본을 메모리에 준비한 뒤 G76 확인/재진입과 G77 읽기만으로 데이터가 변하지 않음을 검사한다.
it("preserves saved domains and restores the same timer through G76 and readonly G77", async () => {
  const now = () => Date.parse("2024-02-07T00:00:00Z"), s = contractSetup(now);
  const tasks = createTaskStore(s.runtime, s.projects, s.team), time = createTimeStore(s.runtime, s.projects, tasks, s.team, () => 1000), templates = createTemplateStore(s.runtime), services = createServiceStore(s.runtime), scheduling = createSchedulingStore(s.runtime);
  const payments = createInvoicePaymentStore(s.runtime), invoices = createInvoiceStore(s.runtime, s.projects, s.clients, { now, company: s.company, services, auth: s.auth, payments });
  const proposals = createProposalStore(s.runtime, s.clients, s.projects, s.company, s.auth), forms = createFormStore(s.runtime, s.clients, s.projects), ledger = createBookkeepingStore(s.runtime, invoices, s.projects, s.clients), automation = createProposalAutomationStore(s.runtime, proposals, scheduling);
  const dashboard = createDashboardStore(s.runtime, { projects: s.projects, tasks, time, invoices, forms, proposals, contracts: s.store }, now), portal = createPortalStore(s.runtime, s.company);
  const stops = [s.auth, tasks, time, templates, services, scheduling, payments, invoices, proposals, forms, ledger, automation, dashboard, portal].map(store => store.connect());
  try {
    const draft = await finish(invoices.create(s.scope, { ...invoices.initialDraft(s.scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2", issued: "2024-02-06", due: "2024-02-06" }, "g76-existing-invoice", signal()));
    const priced = await finish(invoices.updateDocument(s.scope, draft.id, draft.revision, { ...draft, content: { ...draft.content, tax: "0", discount: "0", items: [{ id: `${draft.id}:item:work`, name: "Work", description: "", quantity: "1", price: "100", unit: "item", service: null }] } }, "content", signal()));
    const paid = await finish(invoices.recordPayment(s.scope, priced.id, priced.revision, { amount: "20", method: "cash", day: "2024-02-06", note: "", notify: false, message: "" }, "receipt", signal()));
    time.start(s.scope, "studio-a:task-initial-chat-2"); const timer = time.getSnapshot().timer;
    // 기능 : 조회만으로 모든 기존 소비 원본의 읽기 snapshot을 수집한다.
    function sources(): Promise<unknown[]> { return Promise.all([dashboard.read(s.scope, signal()), ledger.read(s.scope, signal()), s.clients.read(s.scope, signal()), templates.read(s.scope, signal()), services.read(s.scope, signal()), scheduling.read(s.scope, signal()), payments.read(s.scope, signal()), invoices.read(s.scope, signal()), ledger.readBankStatus(s.scope, signal()), s.projects.read(s.scope, signal()), s.team.read(s.scope, signal()), tasks.read(s.scope, signal()), s.store.read(s.scope, signal()), proposals.read(s.scope, signal()), forms.read(s.scope, signal())]); }
    const portalBefore = await finish(portal.read(s.scope, signal()));
    const portalSaved = await finish(portal.save(s.scope, { requestId: "portal-header", settingsId: portalBefore.settings.id, revision: portalBefore.settings.revision, patch: { header: new File(["header"], "portal.png", { type: "image/png" }) } }, signal()));
    const contractData = await finish(s.store.read(s.scope, signal()));
    const contract = await finish(s.store.create(s.scope, { ...initialContractBasics(contractData, "studio-a:team-project-2"), templateId: "contract-template:design", region: "CA", businessType: "corporation", scopeText: "Existing scope" }, { ...initialContractPayment(), deposit: "0" }, "existing-contract", signal()));
    const signed = await finish(s.store.sign(s.scope, contract.id, contract.revision, "Original local author", "existing-signature", signal()));
    const prepared = await finish(ledger.prepareExpenseExport(s.scope, emptyExpenseFilters, "personal-preserved-export", signal()));
    const preparedBefore = structuredClone(prepared);
    const documentBrand = s.company.snapshotDocumentBranding(s.scope);
    const company = s.company.company(s.scope.workspaceId), profile = createProfileStore(s.runtime, s.auth), notifications = createNotificationStore(s.runtime), mode = createClientModeStore(s.runtime);
    const releases = [profile, notifications, mode].map(store => store.connect());
    try {
      // 이유 : 사진/알림/입금/서명/CSV는 검사 전 메모리 준비이며 G76/G77 실행 중 생성하지 않는다.
      const initial = await finish(profile.read(s.scope, signal()));
      const personal = await finish(profile.save(s.scope, { requestId: "existing-personal", profileId: initial.id, revision: initial.revision, draft: { firstName: "Stored", lastName: "Person", email: "stored@example.test", title: "Personal", photo: new File(["local"], "personal.png", { type: "image/png" }) } }, signal()));
      const settings = await finish(notifications.read(s.scope, signal()));
      const notification = await finish(notifications.save(s.scope, { requestId: "existing-notification", settingsId: settings.id, revision: settings.revision, draft: { ...notificationDraft(settings), articles: false, timerMinutes: "120" } }, signal()));
      notifications.setDesktop(s.scope, "granted");
      const before = await finish(sources()), authBefore = s.auth.getAccount(s.scope.actorId), contractor = await finish(mode.read(s.scope, s.scope.actorId, signal()));
      expect(await finish(ledger.readExpenseExport(s.scope, "personal-preserved-export", signal()))).toEqual(preparedBefore);
      const intent = s.auth.deletion.begin(s.scope), receipt = await finish(s.auth.deletion.confirm(s.scope, intent, true, signal()));
      expect(receipt.result).toBe("local-confirmation"); expect(s.runtime.getSnapshot().session).toBeNull(); expect(time.getSnapshot().timer).toBeNull();
      s.runtime.setSession("preview-a"); s.scope = { ...s.scope, revision: s.runtime.getSnapshot().revision };
      expect(s.auth.deletion.read(s.scope)).toEqual(receipt); expect(s.auth.getAccount(s.scope.actorId)).toEqual(authBefore);
      expect(await finish(profile.read(s.scope, signal()))).toEqual(personal); expect(await finish(notifications.read(s.scope, signal()))).toEqual(notification); expect(notifications.getSnapshot().desktop).toBe("granted");
      expect(await finish(mode.read(s.scope, s.scope.actorId, signal()))).toEqual(contractor);
      expect(await finish(sources())).toEqual(before); expect(time.getSnapshot().timer).toEqual({ ...timer, scope: s.scope });
    } finally { releases.forEach(release => release()); }
    expect((await finish(portal.read(s.scope, signal()))).settings).toEqual(portalSaved);
    expect(s.store.current(s.scope, signed.id)).toEqual(signed);
    // 이유 : 준비 요청은 접근 차수에 귀속되어 재로그인 후 과거 ID 접근을 허용하지 않으며 이미 복사한 내용은 보존한다.
    await expect(finish(ledger.readExpenseExport(s.scope, "personal-preserved-export", signal()))).rejects.toThrow("unavailable in the current context");
    expect(prepared).toEqual(preparedBefore);
    expect(s.company.snapshotDocumentBranding(s.scope)).toEqual(documentBrand);
    expect(s.company.company(s.scope.workspaceId)).toEqual(company);
    const timeData = await finish(time.read(s.scope, signal())); expect(timeData.entries.reduce((sum, row) => sum + row.seconds, 0)).toBe(3607); expect(timeData.entries.reduce((sum, row) => sum + row.amountMinor, 0)).toBe(2004);
    expect((await finish(invoices.read(s.scope, signal()))).documents.find(row => row.id === paid.id)).toEqual(paid);
    const income = (await finish(ledger.read(s.scope, signal()))).incomes.filter(row => row.source === "invoice"); expect(income).toHaveLength(1); expect(income[0]?.amountMinor).toBe(2000);
  } finally { stops.forEach(stop => stop()); }
});
