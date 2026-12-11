import { useLocale } from "@/lib/i18n/use-locale";
import { CompanyDetailsDialog } from "@/features/company-settings/components/company-details-dialog";
import { useMockAuth } from "@/features/mock-auth";
import { useCompanySetup } from "@/features/company-setup";
import { DashboardActivity,DashboardFinance,DashboardLink,DashboardPromotion,DashboardTime,DashboardTimeline,dashboardGreeting,useDashboard } from "@/features/dashboard";
import { usePreviewEnvironment } from "@/features/preview";
import { DashboardTasks } from "@/features/tasks";
import { useTeam } from "@/features/team";
import "@/styles/bookkeeping.css";
import "@/styles/dashboard.css";
import "@/styles/setup-dashboard.css";
import { ArrowRight,BadgeDollarSign,CalendarDays,FileText,Plus,Send,SquareCheck,UserPlus } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Link,useLocation } from "react-router-dom";
const checklist = ["dash.companyStep", "dash.teamStep", "dash.bookingStep", "dash.formStep", "dash.bookkeepingStep"] as const;
const shortcuts = [
  { title: "dash.invoiceShortcut", path: "/app/invoices?view=create", Icon: BadgeDollarSign },
  { title: "dash.proposalShortcut", path: "/app/proposals?create=proposal", Icon: Send },
  { title: "dash.contractShortcut", path: "/app/contracts?create=contract", Icon: FileText },
  { title: "dash.formShortcut", path: "/app/forms?create=form", Icon: FileText },
] as const;
// 기능 : 정상 목 인증을 마친 계정을 같은 업무 홈으로 연결한다.
export function WorkspaceEntryPage() { return <SetupDashboardPage />; }
// 기능 : 업무 시작·핵심 요약·활동을 먼저 보여주고 준비 안내와 보조 도구를 이어서 제공한다.
export function SetupDashboardPage() {
  const { t, locale } = useLocale();
  const { state: preview } = usePreviewEnvironment(); const { store } = useCompanySetup(); const location = useLocation(); const company = preview.workspaceId ? store.company(preview.workspaceId) : undefined;
  const { state: auth } = useMockAuth();
  const dashboard = useDashboard(); const greeting = dashboardGreeting(dashboard.store.now(), locale);
  const team = useTeam();
  const teamInvited = !team.loading && !team.error && team.rows.some(row => row.role !== "Owner" && row.status !== "expired");
  const focusAfterDetails = useRef(false); const [trialVisible, setTrialVisible] = useState(true); const [detailsOpen, setDetailsOpen] = useState(false); const [loadedLocationKey, setLoadedLocationKey] = useState<string | null>(null); const [hidden, setHidden] = useState(false); const [selected, setSelected] = useState(0);
  const loading = !!location.state?.setupJustCompleted && loadedLocationKey !== location.key;
  const setupDisclosure = useRef<HTMLDetailsElement>(null);
  const setupSummary = useRef<HTMLElement>(null);
  const showSetupButton = useRef<HTMLButtonElement>(null);
  const setupToggleSource = useRef<HTMLButtonElement | null>(null);
  // 기능 : 숨기기와 다시 표시의 초점을 현재 보이는 제어로 옮기고 안내를 바로 열어 준다.
  useLayoutEffect(function restoreSetupToggle() {
    const source = setupToggleSource.current;
    if (!source) return;
    setupToggleSource.current = null;
    if (!hidden && setupDisclosure.current) setupDisclosure.current.open = true;

    const active = document.activeElement;
    if (active !== document.body && active !== source) return;
    const target = hidden ? showSetupButton.current : setupSummary.current;
    target?.focus();
  }, [hidden]);

  // 기능 : 준비 안내를 숨기고 다시 표시할 제어가 나타날 때 초점을 연결한다.
  function hideSetup(event: MouseEvent<HTMLButtonElement>) {
    setupToggleSource.current = event.currentTarget;
    setHidden(true);
  }
  // 기능 : 사용자가 다시 표시한 준비 안내를 열고 기존에 선택한 항목을 보여 준다.
  function showSetup(event: MouseEvent<HTMLButtonElement>) {
    setupToggleSource.current = event.currentTarget;
    setHidden(false);
  }

  // 기능 : 최초 설정 완료 이력에만 로딩을 연결하고 새 이동에 이전 로딩을 남기지 않는다.
  useEffect(function loadInitialDisplay() { if (!location.state?.setupJustCompleted) return; const timer = window.setTimeout(() => setLoadedLocationKey(location.key), 1000); return function stopLoading() { window.clearTimeout(timer); }; }, [location.key, location.state]);
  // 기능 : 모달의 기본 초점 복원이 끝난 뒤 저장 후 선택한 안내 제목으로 이동한다.
  useEffect(function focusSavedStep() { if (detailsOpen || !focusAfterDetails.current) return; focusAfterDetails.current = false; const frame = requestAnimationFrame(() => document.getElementById("setup-checklist-heading")?.focus()); return function cancelFocus() { cancelAnimationFrame(frame); }; }, [detailsOpen, selected]);
  if (!company?.setupComplete) return <section className="page-content"><h1>{t({ key: "dash.setup.incomplete" })}</h1><Link to="/onboarding">{t({ key: "dash.setup.continue" })}</Link></section>;
  return <div className="setup-dashboard" data-company-id={company.id}>
    <header className="setup-greeting">
      <div>
        <p className="workspace-date">{greeting.date} · UTC</p>
        <h1>{t({ key: "workspace.today" })}</h1>
        {preview.session?.name.trim() && <p className="workspace-home-greeting">{t({ key: "dash.greeting", values: { greeting: greeting.greeting, name: preview.session.name.trim().split(/\s+/u)[0] ?? "" } })}</p>}
      </div>
      <DashboardLink className="button button--primary workspace-client-create" to="/app/clients?create=client"><UserPlus className="ui-icon" aria-hidden="true" />{t({ key: "clients.new" })}</DashboardLink>
    </header>
    <div className="setup-dashboard-body">
      {auth.handoff && <p className="setup-selection"><Link to="/auth/continue" state={{ authRevision: auth.handoff.revision, actorId: auth.handoff.actorId }}>{t({ key: "dash.reviewSelection" })}</Link></p>}
      <section className="workspace-quick" aria-labelledby="workspace-quick-heading">
        <h2 id="workspace-quick-heading">{t({ key: "workspace.quick" })}</h2>
        <div className="setup-shortcuts">
          {shortcuts.map(({ title, path, Icon }) => (
            <DashboardLink key={path} to={path}>
              <span className="workspace-shortcut-icon"><Icon size={24} aria-hidden="true" /></span>
              <span>{t({ key: title })}</span>
              <ArrowRight size={17} aria-hidden="true" />
            </DashboardLink>
          ))}
        </div>
      </section>
      <div className="workspace-home-grid">
        <div><DashboardFinance /></div>
        <aside>{loading ? <div className="setup-empty activity"><span role="status" aria-label={t({ key: "dash.initialLoading" })} className="setup-loading"><i /><i /><i /><i /></span></div> : <DashboardActivity />}</aside>
      </div>
      <section className="setup-dashboard-section workspace-tasks" aria-labelledby="workspace-tasks-heading">
        <div className="setup-section-title">
          <h2 id="workspace-tasks-heading">{t({ key: "dash.upcomingTasks" })}</h2>
          <DashboardLink to="/app/tasks?task=new" state={{ taskPanelEntry: true }} aria-label={t({ key: "dash.addTask" })}>
            <Plus size={20} aria-hidden="true" />
          </DashboardLink>
        </div>
        <DashboardTasks />
      </section>
      <div className="workspace-home-insights">{loading ? <div className="setup-empty timeline"><span role="status" aria-label={t({ key: "dash.initialLoading" })} className="setup-loading"><i /><i /><i /><i /></span></div> : <DashboardTimeline />}<DashboardTime /></div>
      {hidden ? <button ref={showSetupButton} type="button" className="setup-show" onClick={showSetup}>{t({ key: "dash.showGettingStarted" })}</button> : <details ref={setupDisclosure} className="workspace-setup"><summary ref={setupSummary}>{t({ key: "workspace.setup" })}</summary>
{!loading && !hidden && <section className="setup-checklist" aria-label={t({ key: "dash.gettingStarted" })}><nav aria-label={t({ key: "dash.checklist" })}>{checklist.map((item, index) => <button key={item} type="button" aria-pressed={selected === index} className={((index === 0 && company.detailsComplete) || (index === 1 && teamInvited)) ? "is-done" : ""} onClick={() => setSelected(index)}><span>{((index === 0 && company.detailsComplete) || (index === 1 && teamInvited)) ? "✓" : index + 1}</span>{t({ key: item })}</button>)}</nav><div className="setup-checklist-detail"><button className="setup-hide" onClick={hideSetup} type="button">{t({ key: "dash.hide" })}</button>{selected === 2 ? <CalendarDays size={30} aria-hidden="true" /> : <SquareCheck size={30} aria-hidden="true" />}<h2 id="setup-checklist-heading" tabIndex={-1}>{t({ key: checklist[selected]! })}</h2>{selected === 0 ? <><p>{t({ key: "dash.companyHelp" })}</p><div><button className="setup-solid" type="button" onClick={() => setDetailsOpen(true)}>{t({ key: "dash.addDetails" })}</button><button type="button" onClick={() => setSelected(1)}>{t({ key: "dash.next" })}</button></div></> : selected === 2 ? <><p>{t({ key: "dash.bookingHelp" })}</p><div><Link className="setup-solid" to="/app/scheduling">{t({ key: "dash.getStarted" })}</Link><button type="button" onClick={() => setSelected(3)}>{t({ key: "dash.next" })}</button></div></> : selected === 3 ? <><p>{t({ key: "dash.formHelp" })}</p><div><Link className="setup-solid" to="/app/forms?create=form">{t({ key: "dash.createForm" })}</Link><button type="button" onClick={() => setSelected(4)}>{t({ key: "dash.next" })}</button></div></> : <><p>{t({ key: selected === 1 ? "dash.teamHelp" : "dash.bookkeepingHelp" })}</p><Link to={selected === 1 ? "/app/settings/team?invite=1" : "/app/bookkeeping"}>{t({ key: selected === 1 ? "nav.invite" : "dash.setUp" })}</Link></>}</div></section>}

      </details>}
      <details className="workspace-more"><summary>{t({ key: "workspace.more" })}</summary><DashboardPromotion /></details>
      {trialVisible && <div className="setup-trial-banner"><span>{t({ key: "dash.trial" })} <Link to="/app/pending/subscription">{t({ key: "dash.upgrade" })}</Link></span><button type="button" aria-label={t({ key: "dash.dismissTrial" })} onClick={() => setTrialVisible(false)}>×</button></div>}
      {detailsOpen && <CompanyDetailsDialog onClose={() => setDetailsOpen(false)} onSaved={() => { focusAfterDetails.current = true; setDetailsOpen(false); setSelected(teamInvited ? 2 : 1); }} />}
    </div>
  </div>;
}
