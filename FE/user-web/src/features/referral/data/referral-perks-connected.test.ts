import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createAuthStore } from "@/features/mock-auth";
import { createClientStore } from "@/features/clients";
import { createProjectStore } from "@/features/projects";
import { createTeamStore } from "@/features/team";
import { createCompanyStore } from "@/features/company-setup/data/create-company-store";
import { createContractStore } from "@/features/contracts";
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
import { createClientModeStore } from "@/features/account-settings/data/create-client-mode-store";
import { createBookkeepingStore } from "@/features/bookkeeping";
import { createSubscriptionStore } from "@/features/product-subscription/data/create-subscription-store";
import { createPerksSource } from "@/features/perks";
import { createReferralSource } from "./referral-source";
import { writeReferralLink } from "./referral-clipboard";
import { referralUrl } from "../model/referral";

// 기능 : 기존 지연만 메모리 시계로 진행하고 모든 거부 결과를 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 각 읽기에는 별도의 취소 신호를 사용한다.
function signal() { return new AbortController().signal; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 기존 메모리 표본의 읽기만 준비하고 추천·혜택 조회/복사 외의 업무 명령 없이 연결 원본을 비교한다.
it("G81 and G82 preserve connected snapshots without executing other goal commands", async () => {
  const runtime = createPreviewRuntime(), now = () => Date.parse("2024-02-07T00:00:00Z");
  const auth = createAuthStore(runtime), clients = createClientStore(runtime), team = createTeamStore(runtime), projects = createProjectStore(runtime, clients, team), company = createCompanyStore(runtime, auth);
  const contracts = createContractStore(runtime, clients, projects, company, auth, now), tasks = createTaskStore(runtime, projects, team), time = createTimeStore(runtime, projects, tasks, team, () => 1000), templates = createTemplateStore(runtime), services = createServiceStore(runtime), scheduling = createSchedulingStore(runtime);
  const payments = createInvoicePaymentStore(runtime), invoices = createInvoiceStore(runtime, projects, clients, { now, company, services, auth, payments }), proposals = createProposalStore(runtime, clients, projects, company, auth), forms = createFormStore(runtime, clients, projects);
  const ledger = createBookkeepingStore(runtime, invoices, projects, clients), automation = createProposalAutomationStore(runtime, proposals, scheduling), dashboard = createDashboardStore(runtime, { projects, tasks, time, invoices, forms, proposals, contracts }, now);
  const portal = createPortalStore(runtime, company), profile = createProfileStore(runtime, auth), notifications = createNotificationStore(runtime), modes = createClientModeStore(runtime), subscription = createSubscriptionStore(runtime);
  const stores = [auth, clients, team, projects, company, contracts, tasks, time, templates, services, scheduling, payments, invoices, proposals, forms, ledger, automation, dashboard, portal, profile, notifications, modes, subscription];
  const stops = stores.map(store => store.connect()); runtime.setSession("preview-a");
  const session = runtime.getSnapshot(), scope = { actorId: session.session!.id, workspaceId: session.workspaceId!, revision: session.revision };
  try {
    // 기능 : 생성/변경/가져오기/가입/해지/시간 시작을 실행하지 않고 기존 읽기 결과를 수집한다.
    function sources() { return Promise.all([clients.read(scope, signal()), team.read(scope, signal()), projects.read(scope, signal()), contracts.read(scope, signal()), tasks.read(scope, signal()), time.read(scope, signal()), templates.read(scope, signal()), services.read(scope, signal()), scheduling.read(scope, signal()), payments.read(scope, signal()), invoices.read(scope, signal()), proposals.read(scope, signal()), forms.read(scope, signal()), ledger.read(scope, signal()), ledger.readBankStatus(scope, signal()), dashboard.read(scope, signal()), portal.read(scope, signal()), profile.read(scope, signal()), notifications.read(scope, signal()), modes.read(scope, scope.actorId, signal()), subscription.read(scope, signal())]); }
    const before = await finish(sources()), snapshots = stores.map(store => store.getSnapshot()), brand = company.snapshotDocumentBranding(scope), identity = auth.getAccount(scope.actorId), timer = time.getSnapshot().timer;
    const referral = createReferralSource(runtime), perks = createPerksSource(runtime), recommendation = await finish(referral.read(scope, signal())), catalog = await finish(perks.read(scope, signal()));
    expect(recommendation).toMatchObject({ invitesSent: 0, successfulReferrals: 0, freeMonths: 0 }); expect(catalog.cards).toHaveLength(5); expect(catalog.cards.flatMap(card => [card.cta, ...(card.inlineCta ? [card.inlineCta] : [])])).toHaveLength(6);
    const url = referralUrl(recommendation!.code, "http://localhost:5173"), writeText = vi.fn().mockRejectedValueOnce({ name: "NotAllowedError" }).mockResolvedValue(undefined);
    await expect(writeReferralLink(url, { writeText })).rejects.toMatchObject({ kind: "denied" }); await writeReferralLink(url, { writeText }); expect(writeText.mock.calls.map(call => call[0])).toEqual([url, url]);
    catalog.cards[0]!.cta.label = "changed returned metadata";
    expect(await finish(referral.read(scope, signal()))).toEqual(recommendation); expect((await finish(perks.read(scope, signal()))).cards[0]!.cta.label).toBe("Become a Certified Life Coach");
    expect(await finish(sources())).toEqual(before); expect(stores.map(store => store.getSnapshot())).toEqual(snapshots); expect(runtime.getSnapshot()).toBe(session); expect(company.snapshotDocumentBranding(scope)).toEqual(brand); expect(auth.getAccount(scope.actorId)).toEqual(identity); expect(time.getSnapshot().timer).toEqual(timer);
    expect(auth.deletion.read(scope)).toBeNull();
  } finally { stops.reverse().forEach(stop => stop()); }
});
