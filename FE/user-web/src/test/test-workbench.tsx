import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "@/features/mock-auth";
import { useCompanySetup } from "@/features/company-setup";
import { ClientEntryContext } from "@/features/clients";
import { ProjectEntryContext } from "@/features/projects";
import { TaskEntryContext } from "@/features/tasks";
import { useTeamStore } from "@/features/team/data/team-context";
import { TeamEntryContext } from "@/features/team";
import { TemplateEntryContext } from "@/features/task-template";
import { CompanyEntryContext } from "@/features/company-settings";
import { useBookkeepingStore } from "@/features/bookkeeping/data/bookkeeping-context";
import { usePortalStore } from "@/features/client-portal/data/portal-context";
import { useContractStore } from "@/features/contracts/data/contract-context";
import { useFormStore } from "@/features/forms/data/form-context";
import { useInvoiceStore } from "@/features/invoices/data/invoice-context";
import { useInvoicePaymentStore } from "@/features/invoices/data/payment-context";
import { useProposalStore } from "@/features/proposals/data/proposal-context";
import { useAutomationStore } from "@/features/proposals/data/proposal-automation-context";
import { useSchedulingStore } from "@/features/scheduling/data/scheduling-context";
import { useServiceStore } from "@/features/services/data/service-context";
import { useSubscriptionStore } from "@/features/product-subscription/data/subscription-context";
import { useProfileStore } from "@/features/account-settings/data/profile-context";
import { useNotificationStore } from "@/features/account-settings/data/notification-context";
import { useClientModeStore } from "@/features/account-settings/data/client-mode-context";
import { PreviewTools } from "./controls/preview-tools";
import { TimeTools } from "./controls/time-tools";
import { ClientTools } from "./controls/client-tools";
import { ProjectTools } from "./controls/project-tools";
import { TaskTools } from "./controls/task-tools";
import { TemplateTools } from "./controls/template-tools";
import { TeamTools } from "./controls/team-tools";
import { CompanyTools } from "./controls/company-controls";

type Entry = { getKey(): string; subscribe(listener: () => void): () => void };
const EntryContext = createContext<Entry | null>(null);
const scenarios = ["normal", "slow", "read-error", "write-error", "empty", "denied", "save-error", "fail-once", "missing", "expired", "callback-error", "connect-error", "toggle-error", "verification-error", "after-save-read-error", "cancel-error", "cancel-read-error", "feedback-error", "feedback-read-error", "unavailable-event", "verify-email", "two-factor"];
// 기능 : 테스트가 실제 저장소의 오류·지연을 준비하며 제품 번들에는 포함되지 않는다.
function ScenarioControl<S extends string>({ store, label, className = "", children }: { store: { subscribe(listener: () => void): () => void; getSnapshot(): { scenario: S }; setScenario(value: S): void }; label: string; className?: string; children?: ReactNode }) {
  const entry = useContext(EntryContext)!; const state = useSyncExternalStore(store.subscribe, store.getSnapshot); const location = useLocation();
  return <details open className={className}><summary>{label}</summary><label>{label}<select aria-label={label} data-subscription-scenario={label === "Subscription scenario" ? "" : undefined} value={state.scenario} onChange={event => { if (entry.getKey() === location.key && store.getSnapshot() === state) store.setScenario(event.currentTarget.value as S); }}>{scenarios.map(value => <option key={value}>{value}</option>)}</select></label>{children}</details>;
}
// 기능 : 라우터 통합 테스트에만 상태 준비 제어를 주입하고 실제 화면과 저장 명령은 그대로 사용한다.
export function TestWorkbench({ source }: { source: { getLocation(): { key: string }; subscribe(listener: () => void): () => void } }) {
  const entry = useMemo(() => ({ getKey: () => source.getLocation().key, subscribe: source.subscribe }), [source]);
  return <EntryContext.Provider value={entry}><TestWorkbenchBody /></EntryContext.Provider>;
}
// 기능 : 현재 업무 화면의 테스트 준비 제어만 조합한다.
function TestWorkbenchBody() {
  const entry = useContext(EntryContext)!;
  const location = useLocation(), path = location.pathname; const { state: preview } = usePreviewEnvironment();
  const team = useTeamStore();
  const auth = useMockAuth(), company = useCompanySetup(), ledger = useBookkeepingStore(), portal = usePortalStore(), contracts = useContractStore(), forms = useFormStore(), invoices = useInvoiceStore(), payments = useInvoicePaymentStore(), proposals = useProposalStore(), automation = useAutomationStore(), scheduling = useSchedulingStore(), services = useServiceStore(), subscription = useSubscriptionStore(), profile = useProfileStore(), notifications = useNotificationStore(), mode = useClientModeStore();
  const scope = { actorId: preview.session?.id ?? "preview-a", workspaceId: preview.workspaceId ?? "", revision: preview.revision };
  return <aside data-test-workbench><div className="app-local-tools"><a href="/">Test focus target</a><PreviewTools />{path.startsWith("/app") && preview.session && <TimeTools />}</div>
    <ScenarioControl store={auth.store} label="Authentication scenario" className="auth-tools" />
    {path === "/onboarding" && <ScenarioControl store={company.store} label="Setup scenario" className="setup-local" />}
    {preview.session && <QueryScope><ClientEntryContext.Provider value={entry}><ProjectEntryContext.Provider value={entry}><TaskEntryContext.Provider value={entry}><TeamEntryContext.Provider value={entry}><TemplateEntryContext.Provider value={entry}><CompanyEntryContext.Provider value={entry}>
      {path.startsWith("/app/clients") && (location.search.includes("portal") ? <ScenarioControl store={portal.store} label="Portal scenario" className="portal-tools" /> : <ClientTools />)}
      {path.startsWith("/app/projects") && <ProjectTools />}
      {path.startsWith("/app/tasks") && (location.search.includes("Templates") ? <TemplateTools /> : <TaskTools />)}
      {path === "/app/settings/team" && <TeamTools store={team.store} state={team.state} scope={scope} owner={preview.session.role === "owner"} />}
      {["/app/settings/company", "/app/settings/branding"].includes(path) && <CompanyTools />}
      {path === "/app/settings/profile" && <ScenarioControl store={profile.store} label="Profile scenario" className="company-tools" />}
      {path === "/app/settings/notifications" && <ScenarioControl store={notifications.store} label="Notification scenario" className="company-tools" />}
      {path === "/app/settings/client-mode" && <ScenarioControl store={mode.store} label="Client Mode scenario" className="company-tools" />}
      {(path.startsWith("/app/bookkeeping") || path === "/app/settings/integrations") && <ScenarioControl store={ledger.store} label="Bookkeeping scenario" className={path.includes("integrations") ? "company-tools" : "ledger-preview-tools"} />}
      {path.startsWith("/app/contracts") && <ScenarioControl store={contracts.store} label="Contract scenario" className="contract-tools" />}
      {path.startsWith("/app/forms") && <ScenarioControl store={forms.store} label="Form scenario" className="form-tools"><button onClick={() => void forms.store.loadSamples(scope, new AbortController().signal)}>Load recorded 0 / 2 response samples</button></ScenarioControl>}
      {path.startsWith("/app/invoices") && <><ScenarioControl store={invoices.store} label="Invoice scenario" /><label>Recorded invoice sample<select aria-label="Recorded invoice sample" value={invoices.state.sample} onChange={event => invoices.store.setSample(event.target.value as "initial" | "later")}><option value="initial">initial</option><option value="later">later</option></select></label><ScenarioControl store={payments.store} label="Payment scenario" /></>}
      {path.startsWith("/app/proposals") && <><ScenarioControl store={proposals.store} label="Proposal scenario" /><ScenarioControl store={automation.store} label="Automation scenario" /></>}
      {path.startsWith("/app/scheduling") && <ScenarioControl store={scheduling.store} label="Scheduling scenario" className="scheduling-tools" />}
      {path.startsWith("/app/services") && <ScenarioControl store={services.store} label="Service scenario" />}
      {path === "/app/settings/subscription" && <ScenarioControl store={subscription.store} label="Subscription scenario" className="company-tools" />}
    </CompanyEntryContext.Provider></TemplateEntryContext.Provider></TeamEntryContext.Provider></TaskEntryContext.Provider></ProjectEntryContext.Provider></ClientEntryContext.Provider></QueryScope>}
    {(path.startsWith("/invite/") || path.startsWith("/app/invitations/")) && <ScenarioControl store={team.store} label="Invitation scenario" className="invitation-tools" />}
    {path.startsWith("/book/") && <ScenarioControl store={scheduling.store} label="Booking scenario" className="booking-preview-tools" />}
  </aside>;
}
