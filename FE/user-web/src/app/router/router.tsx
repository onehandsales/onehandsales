import { PerksPage, PerksRedirect } from "@/pages/perks";
import { ReferralPage, ReferralRedirect, ReferralLandingPage } from "@/pages/referral";
import { SubscriptionPage, SubscriptionRedirect } from "@/pages/subscription";
import { IntegrationsPage, IntegrationsRedirect } from "@/pages/integrations";
import { BookkeepingPage, BookkeepingRedirect } from "@/pages/bookkeeping";
import { InvoicesPage, InvoicesRedirect } from "@/pages/invoices";
import { SchedulingPage, SchedulingRedirect, PublicBookingPage } from "@/pages/scheduling";
import { FormsPage, FormsRedirect, PublicFormPage } from "@/pages/forms";
import { ContractsPage, ContractsRedirect } from "@/pages/contracts";
import { ProposalsPage, ProposalsRedirect } from "@/pages/proposals";
import { ServicesPage, ServicesRedirect } from "@/pages/services";
import { TimeTrackingPage, TimeTrackingRedirect } from "@/pages/time-tracking";
import { TasksPage } from "@/pages/tasks";
import { ProjectsPage } from "@/pages/projects";
import { ClientsPage } from "@/pages/clients";
import { InvitationPage } from "@/pages/invitation";
import { ClientModePage, ClientModeRedirect } from "@/pages/client-mode";
import { ProfileSettingsPage, NotificationSettingsPage, NotificationSettingsRedirect } from "@/pages/account-settings";
import { TeamSettingsPage } from "@/pages/team-settings";
import { BrandingSettingsPage } from "@/pages/branding-settings";
import { CompanySettingsPage } from "@/pages/company-settings";
import { PublicProfilePage } from "@/pages/public-profile";
import { createBrowserRouter } from "react-router-dom";
import { ResetRequestPage, NewPasswordPage } from "@/pages/password-reset";
import { AuthContinuePage, AuthFuturePage, AppFuturePage } from "@/pages/auth-boundary";
import { TwoFactorPage } from "@/pages/two-factor";
import { AuthLayout } from "../layouts/auth-layout";
import { SignupPage } from "@/pages/signup";
import type { AuthEntrySource } from "@/features/mock-auth";
import { EmailVerificationPage } from "@/pages/auth-handoff";
import { OnboardingPage } from "@/pages/onboarding";
import { WorkspaceEntryPage } from "@/pages/setup-dashboard";
import { PreviewFrame } from "../layouts/preview-frame";
import { AppShell } from "../layouts/app-shell";
import { RouteFrame } from "../layouts/route-frame";
import { HelpLayout } from "../layouts/help-layout";
import { HelpPage } from "@/pages/help";
import { CompanyPage } from "@/pages/company";
import { companyRoutes, type CompanyHistoryRouter } from "@/features/public-company";
import { SupportPage } from "@/pages/support";
import { PublicLayout } from "../layouts/public-layout";
import { QueryScope } from "../providers/query-scope";
import { PublicPendingPage } from "@/pages/public-pending";
import { publicDestinations } from "@/features/public-web";
import { PublicPage } from "@/pages/public";
import { IntroductionPage } from "@/pages/introduction";
import { PricingPage } from "@/pages/pricing";
import { ReviewsPage } from "@/pages/reviews";
import { BlogPage } from "@/pages/blog";
import { TemplatesPage } from "@/pages/templates";
import { InvoiceGeneratorPage } from "@/pages/invoice-generator";
import { templateRoutes } from "@/features/public-template";
import { commercialPendingDestinations, commercialRoutes } from "@/features/public-commercial";
import { introductionRoutes, introductionPendingDestinations } from "@/features/public-introduction";
import { LoginPage } from "@/pages/login";
import { WorkspacePage } from "@/pages/workspace";
import { SharedPage } from "@/pages/shared";
import { ComponentsPage } from "@/pages/components";
import { NotFoundPage, AppNotFoundPage } from "@/pages/not-found";
import { WorkspaceAlias, WorkspaceBoundary, WorkspaceContentScope, SharedBoundary, RouteFailure } from "./route-boundaries";

// 기능 : 공개 예약은 workspace·유형 ID로 같은 문서를 구분해 slug 복구 때 외부 초점을 유지한다.
function bookingFocusIdentity(params: Readonly<Record<string, string | undefined>>) { return JSON.stringify(["booking", params.workspaceId, params.eventTypeId]); }

// 기능 : React 반영 전 확정된 현재 이력 키를 도움말 저장과 셸 탐색 경계에 공급한다.
function readRouteEntryKey(): string { return router.state.location.key; }

// 의미 : 인증과 직접 연결된 사업 설정에 실제 이력의 읽기·구독 경계만 공급한다.
const authEntrySource: AuthEntrySource = {
  getKey: readRouteEntryKey,
  // 기능 : 인증 화면이 React 정리 전에도 이전 방문의 요청을 중단하게 한다.
  subscribe: (listener: () => void) => router.subscribe(listener),
};

// 의미 : 회사 이력 추적에는 라우터의 읽기·구독 포트만 주입하며 feature에서 앱을 역참조하지 않는다.
const companyHistoryRouter: CompanyHistoryRouter = {
  // 기능 : 화면 반영 전 확정된 주소와 키를 제공한다.
  getLocation: () => router.state.location,
  // 기능 : 방문·교체·뒤로 이동의 종류를 제공한다.
  getAction: () => router.state.historyAction,
  // 기능 : 이력 추적 소유자가 라우터 구독을 등록하고 해제하게 한다.
  subscribe: (listener: () => void) => router.subscribe(listener),
};

export const router = createBrowserRouter([{
  element: <RouteFrame companyHistoryRouter={companyHistoryRouter} />, errorElement: <RouteFailure />, children: [
    { path: "/referral/:code", element: <ReferralLandingPage /> },
    { path: "/book/:workspaceId/:eventTypeId/:slug?", handle: { focusIdentity: bookingFocusIdentity }, element: <PublicBookingPage entrySource={authEntrySource} /> },
    { path: "/f/:workspaceId/:formId", element: <PublicFormPage entrySource={authEntrySource} /> },
    { path: "/invite/:workspaceId/:invitationId", element: <InvitationPage entrySource={authEntrySource} /> },
    { path: "/app/invitations/:workspaceId/:invitationId", element: <InvitationPage entrySource={authEntrySource} /> },
    { path: "/u/:slug", element: <PublicProfilePage /> },
    { path: "/onboarding", element: <OnboardingPage entrySource={authEntrySource} /> },
    { element: <AuthLayout />, children: [{ path: "/auth/continue", element: <AuthContinuePage /> }, { path: "/password/reset", element: <ResetRequestPage entrySource={authEntrySource} /> }, { path: "/password/new", element: <NewPasswordPage entrySource={authEntrySource} /> }, { path: "/verify-email/request", element: <AuthFuturePage /> }, { path: "/signup", element: <SignupPage entrySource={authEntrySource} /> }, { path: "/login", element: <LoginPage entrySource={authEntrySource} /> }, { path: "/two-factor", element: <TwoFactorPage entrySource={authEntrySource} /> }, { path: "/verify-email", element: <EmailVerificationPage entrySource={authEntrySource} /> }] },
    { element: <QueryScope><HelpLayout getEntryKey={readRouteEntryKey} /></QueryScope>, children: [
      { path: "/help", element: <HelpPage /> }, { path: "/help/collections/:collectionId", element: <HelpPage /> }, { path: "/help/articles/:articleId", element: <HelpPage /> },
    ] },
    { element: <QueryScope><PublicLayout /></QueryScope>, children: [
      { path: "/", element: <PublicPage /> },
      { path: "/pricing", element: <PricingPage /> },
      { path: "/support", element: <SupportPage /> },
      ...companyRoutes.map(route => ({ path: route.path, element: <CompanyPage /> })),
      { path: "/reviews", element: <ReviewsPage /> },
      { path: "/invoice-generator", element: <InvoiceGeneratorPage /> },
      { path: "/blog", element: <BlogPage /> },
      { path: "/blog/:slug", element: <BlogPage /> },
      ...[...new Set([...templateRoutes.map(route => route.path), ...publicDestinations.filter(item => item.goal === "G06").map(item => item.path.split(/[?#]/)[0] ?? "/templates")])].map(path => ({ path, element: <TemplatesPage /> })),
      { path: "/templates/:type", element: <TemplatesPage /> },
      ...introductionRoutes.map(route => ({ path: route.path, element: <IntroductionPage key={route.id} id={route.id} /> })),
      ...[...new Set([...publicDestinations, ...introductionPendingDestinations, ...commercialPendingDestinations].map(item => item.path.split(/[?#]/)[0] ?? "/"))].filter(path => path !== "/signup" && path !== "/login" && path !== "/help" && path !== "/support" && path !== "/invoice-generator" && !path.startsWith("/blog") && !publicDestinations.some(item => item.goal === "G06" && item.path.split(/[?#]/)[0] === path) && ![...introductionRoutes, ...commercialRoutes, ...templateRoutes, ...companyRoutes].some(route => route.path === path)).map(path => ({ path, element: <PublicPendingPage /> })),
    ] },
    { element: <WorkspaceBoundary />, children: [
      { element: <WorkspaceContentScope />, children: [{ path: "/app/perks", element: <PerksPage entrySource={authEntrySource} /> }, { path: "/app/pending/perks", element: <PerksRedirect /> }] },
      { element: <WorkspaceContentScope />, children: [{ path: "/app/referral", element: <ReferralPage entrySource={authEntrySource} /> }, { path: "/app/pending/referral", element: <ReferralRedirect /> }] },
      { element: <AppShell getEntryKey={readRouteEntryKey} entrySource={authEntrySource} />, children: [
      { element: <WorkspaceContentScope />, children: [
      { path: "/app/bookkeeping", element: <BookkeepingPage /> }, { path: "/app/pending/bookkeeping", element: <BookkeepingRedirect /> },
      { path: "/app/pending/expenses", element: <BookkeepingRedirect expenses /> },
      { path: "/app/invoices", element: <InvoicesPage /> }, { path: "/app/invoices/:invoiceId", element: <InvoicesPage /> }, { path: "/app/pending/invoices", element: <InvoicesRedirect /> },
      { path: "/app/scheduling", element: <SchedulingPage entrySource={authEntrySource} /> },
      ...["booking", "scheduling"].map(path => ({ path: `/app/pending/${path}`, element: <SchedulingRedirect /> })),
      { path: "/app/forms", element: <FormsPage entrySource={authEntrySource} /> }, { path: "/app/forms/:formId", element: <FormsPage entrySource={authEntrySource} /> },
      ...["forms", "form", "contact-form"].map(path => ({ path: `/app/pending/${path}`, element: <FormsRedirect /> })),
      { path: "/app/contracts", element: <ContractsPage /> }, { path: "/app/contracts/:contractId", element: <ContractsPage /> }, { path: "/app/pending/contracts", element: <ContractsRedirect /> }, { path: "/app/pending/contract", element: <ContractsRedirect /> },
      { path: "/app/proposals", element: <ProposalsPage /> }, { path: "/app/proposals/:proposalId", element: <ProposalsPage /> }, { path: "/app/pending/proposals", element: <ProposalsRedirect /> },
      { path: "/app/services", element: <ServicesPage /> }, { path: "/app/pending/services", element: <ServicesRedirect /> },
      { path: "/app/time-tracking", element: <TimeTrackingPage /> }, { path: "/app/pending/time-tracking", element: <TimeTrackingRedirect /> },
      { path: "/app/clients", element: <ClientsPage /> }, { path: "/app/clients/:clientId", element: <ClientsPage /> }, { path: "/app/pending/clients", element: <WorkspaceAlias pathname="/app/clients" /> },
      { path: "/app/pending/projects", element: <WorkspaceAlias pathname="/app/projects" /> }, { path: "/app/projects", element: <ProjectsPage /> }, { path: "/app/projects/:projectId", element: <ProjectsPage /> }, { path: "/app/pending/tasks", element: <WorkspaceAlias pathname="/app/tasks" /> }, { path: "/app/tasks", element: <TasksPage /> }, { path: "/app/settings/profile", element: <ProfileSettingsPage /> }, { path: "/app/settings/notifications", element: <NotificationSettingsPage /> }, { path: "/app/pending/notifications", element: <NotificationSettingsRedirect /> },
      { path: "/app/settings/subscription", element: <SubscriptionPage entrySource={authEntrySource} /> }, { path: "/app/pending/subscription", element: <SubscriptionRedirect /> },
      { path: "/app/settings/integrations", element: <IntegrationsPage /> }, { path: "/app/pending/integrations", element: <IntegrationsRedirect /> },
      { path: "/app/settings/client-mode", element: <ClientModePage /> }, { path: "/app/pending/client-mode", element: <ClientModeRedirect /> },
      { path: "/app/pending/team", element: <WorkspaceAlias pathname="/app/settings/team" /> }, { path: "/app/pending/:destination", element: <AppFuturePage /> }, { path: "/app/settings/company", element: <CompanySettingsPage /> }, { path: "/app/settings/branding", element: <BrandingSettingsPage /> }, { path: "/app/settings/team", element: <TeamSettingsPage /> },
      { path: "/app", element: <WorkspaceEntryPage /> },
      { path: "/app/preview", element: <WorkspacePage /> },
      { path: "/app/items/:itemId", element: <WorkspacePage /> },
      ] },
      ] },
      { path: "/app/*", handle: { notFound: true }, element: <AppNotFoundPage /> },
    ] },
    { element: <PreviewFrame entrySource={authEntrySource} />, children: [
    { element: <SharedBoundary />, children: [{ path: "/share/:shareId", element: <SharedPage /> }] },
    { path: "/components", element: <ComponentsPage /> },
    ] },
    { path: "*", handle: { notFound: true }, element: <NotFoundPage /> },
  ],
}]);
