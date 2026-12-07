import { AccountEntryContext } from "@/features/account-settings";
import { PortalEntryContext } from "@/features/client-portal";
import { InvoiceEntryContext } from "@/features/invoices";
import { ContractEntryContext } from "@/features/contracts";
import { ProposalEntryContext } from "@/features/proposals";
import { ServiceEntryContext } from "@/features/services";
import { DashboardEntryContext } from "@/features/dashboard";
import { ReferralReturnFocus } from "@/features/referral";
import { DashboardReturn } from "@/features/dashboard";
import { GlobalSearch, SearchReturn, SearchEntryContext } from "@/features/global-search";
import { TimeEntryContext, TimerTracker, TimeTools, TimeEntryHost, TimeFeedback } from "@/features/time-tracking";
import "@/styles/time-tracking.css";
import { TemplateApplyHost, TemplateEntryContext } from "@/features/task-template";
import "@/styles/task-templates.css";
import { TaskEntryContext, TaskHost, TaskFeedback, TaskBatchFeedback } from "@/features/tasks";
import "@/styles/tasks.css";
import { ProjectCreateHost, ProjectEntryContext } from "@/features/projects";
import "@/styles/projects.css";
import { CreateMenu } from "@/features/app-shell/create-menu";
import { ClientCreateHost, ClientEntryContext } from "@/features/clients";
import { BookkeepingEntryContext, ExpenseCreateHost } from "@/features/bookkeeping";
import "@/styles/bookkeeping.css";
import { QueryScope } from "../providers/query-scope";
import "@/styles/clients.css";
import { invitationAccess } from "@/features/preview";
import { useWorkspaceNavigation } from "@/features/app-shell/use-workspace-navigation";
import { Link, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { Menu } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { PreviewTools } from "@/features/preview";
import { usePreviewEnvironment } from "@/features/preview";
import { AccountMenu, type AuthEntrySource } from "@/features/mock-auth";
import { useCompanySetup } from "@/features/company-setup";
import { CompanyEntryContext } from "@/features/company-settings";
import { TeamEntryContext } from "@/features/team";
import { AppSidebar } from "@/features/app-shell/sidebar";
import "@/styles/app-shell.css";

// 기능 : 내부 메뉴·검색·전역 생성과 복귀 제어에 실제 방문과 공통 접근 문맥을 공급한다.
export function AppShell({ getEntryKey, entrySource }: { getEntryKey: () => string; entrySource: AuthEntrySource }) {
  const location = useLocation(); const [params] = useSearchParams();
  const { state: preview } = usePreviewEnvironment(); const invited = !!invitationAccess(preview);
  const { store: companies } = useCompanySetup();
  const { collapsed, mobileOpen, desktopSidebar, mobileTrigger, toggleSidebar, openMobile, closeMobile, guardNavigation } = useWorkspaceNavigation(getEntryKey);
  return <AccountEntryContext.Provider value={entrySource}><PortalEntryContext.Provider value={entrySource}><InvoiceEntryContext.Provider value={entrySource}><ContractEntryContext.Provider value={entrySource}><ProposalEntryContext.Provider value={entrySource}><ServiceEntryContext.Provider value={entrySource}><DashboardEntryContext.Provider value={entrySource}><BookkeepingEntryContext.Provider value={entrySource}><TimeEntryContext.Provider value={entrySource}><TemplateEntryContext.Provider value={entrySource}><TaskEntryContext.Provider value={entrySource}><SearchEntryContext.Provider value={entrySource}><ProjectEntryContext.Provider value={entrySource}><ClientEntryContext.Provider value={entrySource}><TeamEntryContext.Provider value={entrySource}><CompanyEntryContext.Provider value={entrySource}><div className={`app-shell${collapsed ? " has-collapsed-sidebar" : ""}${invited ? " is-invited" : ""}`}>
    <aside onClickCapture={guardNavigation} ref={desktopSidebar} className="app-sidebar-desktop"><AppSidebar collapsed={collapsed} onToggle={toggleSidebar} /></aside>
    <header className="app-toolbar"><button type="button" className="app-mobile-toggle" ref={mobileTrigger} aria-label="Open workspace menu" aria-expanded={mobileOpen} onClick={openMobile}><Menu size={22} aria-hidden="true" /></button><QueryScope key={preview.revision + ":search"}><GlobalSearch /></QueryScope><div className="app-toolbar-actions">{!invited && <Link className="app-upgrade" to="/app/pending/subscription">Upgrade Now</Link>}<QueryScope key={preview.revision + ":time"}><TimerTracker /></QueryScope>{!invited && <CreateMenu getEntryKey={getEntryKey} />}<AccountMenu entrySource={entrySource} compact workspaceName={companies.company(preview.workspaceId ?? "")?.name} /></div></header>
    <main id="main-content" className="app-main" tabIndex={-1}><SearchReturn /><DashboardReturn /><ReferralReturnFocus getEntryKey={getEntryKey} /><Outlet /></main>
    <footer className="app-local-tools"><Link to="/app/preview">Foundation verification</Link><Link to="/">Public site</Link><Link to="/share/sample">Shared preview</Link><PreviewTools /><TimeTools /></footer>
    {!invited && params.get("create") === "client" && <QueryScope key={preview.revision + ":" + location.key}><ClientCreateHost /></QueryScope>}
    {!invited && params.get("create") === "expense" && <QueryScope key={preview.revision + ":" + location.key}><ExpenseCreateHost /></QueryScope>}
    {!invited && params.get("create") === "project" && <QueryScope key={preview.revision + ":" + location.key}><ProjectCreateHost /></QueryScope>}
    {params.has("task") && !params.has("applyTemplate") && !params.has("create") && <QueryScope key={preview.revision + ":task:" + location.pathname}><TaskHost /></QueryScope>}
    {params.has("applyTemplate") && !params.has("task") && !params.has("create") && <QueryScope key={preview.revision + ":template-apply:" + location.key}><TemplateApplyHost /></QueryScope>}
    {params.get("timeEntry") === "new" && <QueryScope key={preview.revision + ":manual-time:" + location.key}><TimeEntryHost /></QueryScope>}
    <TaskFeedback /><TaskBatchFeedback /><TimeFeedback />
    {mobileOpen && <Dialog className="workspace-menu-dialog" title="Workspace menu" onClose={closeMobile}><div onClickCapture={guardNavigation}><AppSidebar mobile /></div></Dialog>}
  </div></CompanyEntryContext.Provider></TeamEntryContext.Provider></ClientEntryContext.Provider></ProjectEntryContext.Provider></SearchEntryContext.Provider></TaskEntryContext.Provider></TemplateEntryContext.Provider></TimeEntryContext.Provider></BookkeepingEntryContext.Provider></DashboardEntryContext.Provider></ServiceEntryContext.Provider></ProposalEntryContext.Provider></ContractEntryContext.Provider></InvoiceEntryContext.Provider></PortalEntryContext.Provider></AccountEntryContext.Provider>;
}
