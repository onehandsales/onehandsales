import { createSubscriptionStore, SubscriptionContext } from "@/features/product-subscription";
import { createClientModeStore, ClientModeContext, createProfileStore, ProfileContext, createNotificationStore, NotificationContext, NotificationFeedbackProvider } from "@/features/account-settings";
import { createPortalStore, PortalContext } from "@/features/client-portal";
import { createDashboardStore, DashboardContext } from "@/features/dashboard";
import { createSearchStore, searchSources, SearchContext } from "@/features/global-search";
import { createBookkeepingStore, BookkeepingContext } from "@/features/bookkeeping";
import { createInvoiceStore, InvoiceWorkspaceContext, createInvoicePaymentStore, InvoicePaymentContext } from "@/features/invoices";
import { createSchedulingStore, SchedulingContext } from "@/features/scheduling";
import { createFormStore, FormContext } from "@/features/forms";
import { createContractStore, ContractContext } from "@/features/contracts";
import { createProposalStore, ProposalContext, createProposalAutomationStore, ProposalAutomationContext } from "@/features/proposals";
import { createServiceStore, ServiceContext } from "@/features/services";
import { createTaskStore, TaskContext } from "@/features/tasks";
import { createTemplateStore, TemplateContext } from "@/features/task-template";
import { createProjectStore, ProjectContext } from "@/features/projects";
import { createClientStore, ClientContext } from "@/features/clients";
import { createTeamStore, TeamContext } from "@/features/team";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { PreviewContext } from "@/features/preview/data/preview-context";
import { selectUserRuntime } from "./user-runtime";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { PublicProvider } from "@/features/public-web";
import { createAuthStore, AuthContext } from "@/features/mock-auth";
import { createCompanyStore } from "@/features/company-setup/data/create-company-store";
import { CompanyContext } from "@/features/company-setup/data/company-context";
import { InvoiceProvider } from "@/features/public-invoice";
import { createTimeStore, TimeContext } from "@/features/time-tracking";

// 기능 : 새 앱 전체에 로컬 목 공급자만 조립하고 브라우저 새로고침마다 seed를 새로 만든다.
export function AppProviders({ children }: { children: ReactNode }) {
  // 공개 빌드는 목 실행만 조립한다. 환경 누락을 다른 모드로 해석하지 않는다.
  const [runtime] = useState(() => selectUserRuntime("mock", { mock: createPreviewRuntime }));
  const [scheduling] = useState(() => createSchedulingStore(runtime));
  // 기능 : 예약 저장소를 앱의 실행 문맥 수명에 연결한다.
  useEffect(function connectSchedulingScope() { return scheduling.connect(); }, [scheduling]);
  const [services] = useState(() => createServiceStore(runtime));
  // 기능 : 서비스 저장소를 앱의 실행 문맥 수명에 연결한다.
  useEffect(function connectServiceScope() { return services.connect(); }, [services]);
  const [clients] = useState(() => createClientStore(runtime));
  // 기능 : 고객 저장소 문맥 구독을 앱 수명에 연결한다.
  useEffect(function connectClientScope() { return clients.connect(); }, [clients]);
  const [auth] = useState(() => createAuthStore(runtime));
  const [team] = useState(() => createTeamStore(runtime, { registeredOwner: auth.registeredWorkspaceOwner, revokeAccess: auth.revokeTeamInvitation }));
  // 기능 : 팀 저장소의 문맥 구독을 앱 수명에 연결한다.
  useEffect(function connectTeamScope() { return team.connect(); }, [team]);
  const [projects] = useState(() => createProjectStore(runtime, clients, team));
  // 기능 : 프로젝트 원본과 G17 초대 선택지를 앱 수명에서 연결한다.
  useEffect(function connectProjectScope() { const disconnect = projects.connect(); const disconnectTeam = team.connectProjects(projects); return function cleanup() { disconnectTeam(); disconnect(); }; }, [projects, team]);
  const [invoicePayments] = useState(() => createInvoicePaymentStore(runtime));
  // 기능 : 실제 Stripe 대신 가상 결제 연결 저장소만 앱 수명에 연결한다.
  useEffect(function connectInvoicePayments() { return invoicePayments.connect(); }, [invoicePayments]);
  const [forms] = useState(() => createFormStore(runtime, clients, projects));
  // 기능 : 폼 저장소와 공유 선택지를 기존 작업공간 원본에 연결한다.
  useEffect(function connectFormScope() { return forms.connect(); }, [forms]);
  const [tasks] = useState(() => createTaskStore(runtime, projects, team));
  const [time] = useState(() => createTimeStore(runtime, projects, tasks, team));
  // 기능 : 전역·작업 시간 도메인을 앱 수명과 관계 변경에 연결한다.
  useEffect(function connectTimeScope() { return time.connect(); }, [time]);
  const [templates] = useState(() => createTemplateStore(runtime));
  // 기능 : 템플릿 원본의 실행 문맥을 앱 수명에 연결한다.
  useEffect(function connectTemplateScope() { return templates.connect(); }, [templates]);
  // 기능 : 작업 원본과 프로젝트·팀 관계 구독을 앱 수명에 연결한다.
  useEffect(function connectTaskScope() { return tasks.connect(); }, [tasks]);
  const [subscription] = useState(() => createSubscriptionStore(runtime));
  // 기능 : 제품 구독만 독립 메모리 수명에 연결하며 결제 연결·업무 상태를 변경하지 않는다.
  useEffect(function connectSubscription() { return subscription.connect(); }, [subscription]);
  const [clientMode] = useState(() => createClientModeStore(runtime));
  // 기능 : 읽기 전용 Client Mode 조회를 앱 실행 문맥에 연결한다.
  useEffect(function connectClientMode() { return clientMode.connect(); }, [clientMode]);
  const [notifications] = useState(() => createNotificationStore(runtime));
  // 기능 : 개인 알림과 모의 브라우저 상태를 앱 수명에 연결한다.
  useEffect(function connectNotifications() { return notifications.connect(); }, [notifications]);
  const [profile] = useState(() => createProfileStore(runtime, auth));
  // 기능 : 개인 프로필은 사용자 소유 메모리 수명에 연결한다.
  useEffect(function connectProfile() { return profile.connect(); }, [profile]);
  const [company] = useState(() => createCompanyStore(runtime, auth));
  const [portal] = useState(() => createPortalStore(runtime, company));
  // 기능 : 관리자 포털 설정을 앱 메모리와 회사 브랜딩의 읽기 수명에 연결한다.
  useEffect(function connectPortal() { return portal.connect(); }, [portal]);
  // 기능 : 회사 초안과 저장 결과의 문맥 구독을 앱 수명에 연결한다.
  useEffect(function connectCompanyScope() { return company.connect(); }, [company]);
  // 기능 : 가상 인증 저장소의 실행 문맥 구독을 앱 수명에 연결한다.
  useEffect(function connectAuthScope() { return auth.connect(); }, [auth]);
  const [invoices] = useState(() => createInvoiceStore(runtime, projects, clients, { company, services, auth, payments: invoicePayments }));
  // 기능 : 내부 청구서 설정을 앱 메모리 수명에 연결하고 공개 생성기와 분리한다.
  useEffect(function connectInvoiceScope() { return invoices.connect(); }, [invoices]);
  const [bookkeeping] = useState(() => createBookkeepingStore(runtime, invoices, projects, clients));
  // 기능 : 장부와 청구서 입금의 읽기 연결을 앱 수명에 묶는다.
  useEffect(function connectBookkeeping() { return bookkeeping.connect(); }, [bookkeeping]);
  const [proposals] = useState(() => createProposalStore(runtime, clients, projects, company, auth, undefined, services));
  // 기능 : 제안서 원본과 기존 고객·프로젝트·브랜드 조회를 연결한다.
  useEffect(function connectProposalScope() { return proposals.connect(); }, [proposals]);
  const [automations] = useState(() => createProposalAutomationStore(runtime, proposals, scheduling));
  // 기능 : 문서 자동화 저장과 제안서·예약 유형의 읽기 참조를 앱 수명에 연결한다.
  useEffect(function connectAutomationScope() { return automations.connect(); }, [automations]);
  const [contracts] = useState(() => createContractStore(runtime, clients, projects, company, auth));
  // 기능 : 계약 선택지와 저장소를 기존 업무 원본·앱 수명에 연결한다.
  useEffect(function connectContractScope() { return contracts.connect(); }, [contracts]);
  const [search] = useState(() => createSearchStore(runtime, searchSources({ clients, projects, tasks, invoices, contracts, proposals })));
  // 기능 : 검색 원본 변경과 최근 조회 참조를 앱 메모리 수명에 연결한다.
  useEffect(function connectSearch() { return search.connect(); }, [search]);
  const [dashboard] = useState(() => createDashboardStore(runtime, { projects, tasks, invoices, proposals, contracts, forms, time }));
  // 기능 : 대시보드의 읽기 조합을 앱 수명에 연결하며 업무 이벤트를 생성하지 않는다.
  useEffect(function connectDashboard() { return dashboard.connect(); }, [dashboard]);
  const state = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot);
  return <PreviewContext.Provider value={{ runtime, state }}><AuthContext.Provider value={auth}><CompanyContext.Provider value={company}><TeamContext.Provider value={team}><ClientContext.Provider value={clients}><ProjectContext.Provider value={projects}><TaskContext.Provider value={tasks}><TemplateContext.Provider value={templates}><TimeContext.Provider value={time}><ServiceContext.Provider value={services}><ProposalContext.Provider value={proposals}><ProposalAutomationContext.Provider value={automations}><ContractContext.Provider value={contracts}><FormContext.Provider value={forms}><SchedulingContext.Provider value={scheduling}><InvoicePaymentContext.Provider value={invoicePayments}><InvoiceWorkspaceContext.Provider value={invoices}><BookkeepingContext.Provider value={bookkeeping}><PublicProvider resetRevision={state.revision}><InvoiceProvider resetRevision={state.revision}><SearchContext.Provider value={search}><DashboardContext.Provider value={dashboard}><PortalContext.Provider value={portal}><ProfileContext.Provider value={profile}><NotificationContext.Provider value={notifications}><ClientModeContext.Provider value={clientMode}><SubscriptionContext.Provider value={subscription}><NotificationFeedbackProvider>{children}</NotificationFeedbackProvider></SubscriptionContext.Provider></ClientModeContext.Provider></NotificationContext.Provider></ProfileContext.Provider></PortalContext.Provider></DashboardContext.Provider></SearchContext.Provider></InvoiceProvider></PublicProvider></BookkeepingContext.Provider></InvoiceWorkspaceContext.Provider></InvoicePaymentContext.Provider></SchedulingContext.Provider></FormContext.Provider></ContractContext.Provider></ProposalAutomationContext.Provider></ProposalContext.Provider></ServiceContext.Provider></TimeContext.Provider></TemplateContext.Provider></TaskContext.Provider></ProjectContext.Provider></ClientContext.Provider></TeamContext.Provider></CompanyContext.Provider></AuthContext.Provider></PreviewContext.Provider>;
}
