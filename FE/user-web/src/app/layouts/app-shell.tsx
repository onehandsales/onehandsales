import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { AccountEntryContext } from "@/features/account-settings";
import { CreateMenu, WorkspaceMenu, useWorkspaceNavigation } from "@/features/app-shell";
import { BookkeepingEntryContext,ExpenseCreateHost } from "@/features/bookkeeping";
import { PortalEntryContext } from "@/features/client-portal";
import { ClientBusinessReturn,ClientCreateHost,ClientEntryContext } from "@/features/clients";
import { CompanyEntryContext } from "@/features/company-settings";
import { useCompanySetup } from "@/features/company-setup";
import { ContractEntryContext } from "@/features/contracts";
import { DashboardEntryContext,DashboardReturn } from "@/features/dashboard";
import { FormEntryContext } from "@/features/forms";
import { GlobalSearch,SearchEntryContext,SearchReturn } from "@/features/global-search";
import { InvoiceEntryContext } from "@/features/invoices";
import { AccountMenu,type AuthEntrySource } from "@/features/mock-auth";
import { invitationAccess,usePreviewEnvironment } from "@/features/preview";
import { ProjectCreateHost,ProjectEntryContext } from "@/features/projects";
import { ProposalEntryContext } from "@/features/proposals";
import { ReferralReturnFocus } from "@/features/referral";
import { ServiceEntryContext } from "@/features/services";
import { TemplateApplyHost,TemplateEntryContext } from "@/features/task-template";
import { TaskBatchFeedback,TaskEntryContext,TaskFeedback,TaskHost } from "@/features/tasks";
import { TeamEntryContext } from "@/features/team";
import { TimeEntryContext,TimeEntryHost,TimeFeedback,TimerTracker } from "@/features/time-tracking";
import "@/styles/app-shell.css";
import "@/styles/bookkeeping.css";
import "@/styles/clients.css";
import "@/styles/projects.css";
import "@/styles/task-templates.css";
import "@/styles/tasks.css";
import "@/styles/time-tracking.css";
import { Menu } from "lucide-react";
import { Link,Outlet,useLocation,useSearchParams } from "react-router-dom";
import { QueryScope } from "../providers/query-scope";

// 기능 : 내부 메뉴·검색·전역 생성과 복귀 제어에 실제 방문과 공통 접근 문맥을 공급한다.
export function AppShell({ getEntryKey, entrySource }: { getEntryKey: () => string; entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const location = useLocation(); const [params] = useSearchParams();
  const { state: preview } = usePreviewEnvironment(); const invited = !!invitationAccess(preview);
  const { store: companies } = useCompanySetup();
  const { menuOpen, menuTrigger, openMenu, closeMenu, guardNavigation } = useWorkspaceNavigation(getEntryKey);
  return <FormEntryContext.Provider value={entrySource}><AccountEntryContext.Provider value={entrySource}><PortalEntryContext.Provider value={entrySource}><InvoiceEntryContext.Provider value={entrySource}><ContractEntryContext.Provider value={entrySource}><ProposalEntryContext.Provider value={entrySource}><ServiceEntryContext.Provider value={entrySource}><DashboardEntryContext.Provider value={entrySource}><BookkeepingEntryContext.Provider value={entrySource}><TimeEntryContext.Provider value={entrySource}><TemplateEntryContext.Provider value={entrySource}><TaskEntryContext.Provider value={entrySource}><SearchEntryContext.Provider value={entrySource}><ProjectEntryContext.Provider value={entrySource}><ClientEntryContext.Provider value={entrySource}><TeamEntryContext.Provider value={entrySource}><CompanyEntryContext.Provider value={entrySource}><div className={`app-shell${invited ? " is-invited" : ""}`}>
    <header className="app-toolbar" onClickCapture={guardNavigation}>
      <button type="button" className="app-menu-trigger" ref={menuTrigger} aria-label={t({ key: "nav.open" })} aria-haspopup="dialog" aria-expanded={menuOpen} onClick={openMenu}><Menu className="ui-icon" aria-hidden="true" /><span>{t({ key: "workspace.all" })}</span></button>
      <Link className="app-brand" to={invited ? "/app/projects" : "/app"} aria-label={t({ key: "nav.home" })}><OneHandBrand /></Link>
      <div className="app-toolbar-actions">
        <QueryScope key={preview.revision + ":search"}><GlobalSearch /></QueryScope>
        <QueryScope key={preview.revision + ":time"}><TimerTracker /></QueryScope>
        {!invited && <CreateMenu getEntryKey={getEntryKey} />}
        <AccountMenu entrySource={entrySource} compact workspaceName={companies.company(preview.workspaceId ?? "")?.name} />
      </div>
    </header>
    <aside className="app-sidebar-desktop" onClickCapture={guardNavigation}><WorkspaceMenu sidebar /></aside>
    <main id="main-content" className="app-main" tabIndex={-1}><SearchReturn /><DashboardReturn /><ClientBusinessReturn /><ReferralReturnFocus getEntryKey={getEntryKey} /><Outlet /></main>

    {!invited && params.get("create") === "client" && <QueryScope key={preview.revision + ":" + location.key}><ClientCreateHost /></QueryScope>}
    {!invited && params.get("create") === "expense" && <QueryScope key={preview.revision + ":" + location.key}><ExpenseCreateHost /></QueryScope>}
    {!invited && params.get("create") === "project" && <QueryScope key={preview.revision + ":" + location.key}><ProjectCreateHost /></QueryScope>}
    {params.has("task") && !params.has("applyTemplate") && !params.has("create") && <QueryScope key={preview.revision + ":task:" + location.pathname}><TaskHost /></QueryScope>}
    {params.has("applyTemplate") && !params.has("task") && !params.has("create") && <QueryScope key={preview.revision + ":template-apply:" + location.key}><TemplateApplyHost /></QueryScope>}
    {params.get("timeEntry") === "new" && <QueryScope key={preview.revision + ":manual-time:" + location.key}><TimeEntryHost /></QueryScope>}
    <TaskFeedback /><TaskBatchFeedback /><TimeFeedback />
    {menuOpen && <Dialog className="workspace-menu-dialog" title={t({ key: "workspace.all" })} onClose={closeMenu} canRestoreFocus={() => getEntryKey() === location.key}><div onClickCapture={guardNavigation}><WorkspaceMenu /></div></Dialog>}
  </div></CompanyEntryContext.Provider></TeamEntryContext.Provider></ClientEntryContext.Provider></ProjectEntryContext.Provider></SearchEntryContext.Provider></TaskEntryContext.Provider></TemplateEntryContext.Provider></TimeEntryContext.Provider></BookkeepingEntryContext.Provider></DashboardEntryContext.Provider></ServiceEntryContext.Provider></ProposalEntryContext.Provider></ContractEntryContext.Provider></InvoiceEntryContext.Provider></PortalEntryContext.Provider></AccountEntryContext.Provider></FormEntryContext.Provider>;
}
