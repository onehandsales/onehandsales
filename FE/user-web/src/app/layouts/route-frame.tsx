import { useMockAuth } from "@/features/mock-auth";
import { usePreviewEnvironment } from "@/features/preview";
import { useEffect, useRef } from "react";
import { Outlet, ScrollRestoration, useLocation, useMatches } from "react-router-dom";
import { introductionRoutes } from "@/features/public-introduction";
import { commercialRoutes } from "@/features/public-commercial";
import { contentRoutes } from "@/features/public-content";
import { companyRoutes, companyPath, useCompanyHistory, type CompanyHistoryRouter } from "@/features/public-company";
import { templateRoutes } from "@/features/public-template";
import { appNavigation } from "@/features/app-shell/navigation";

// 기능 : 객체 ID나 데이터에 손대지 않고 기존 내부 탐색 경로의 문서 제목을 구분한다.
function workspaceTitle(pathname: string): string | undefined {
  const path = pathname.toLowerCase().replace(/\/+$/, "");
  if (!/^\/app(?:\/|$)/.test(path)) return undefined;
  const navigation = appNavigation.flatMap(group => group.items).find(item =>
    path === item.path || (item.path !== "/app" && path.startsWith(item.path + "/")),
  );
  if (navigation) return navigation.name;
  const settings: Record<string, string> = {
    profile: "Profile Settings", notifications: "Notifications", company: "Company Settings",
    branding: "Branding", team: "Team", integrations: "Integrations & Data",
    subscription: "Subscription", "client-mode": "Client Mode",
    referral: "Refer a friend", perks: "Bonsai Perks",
  };
  const section = /^\/app\/(?:settings\/|pending\/)?([^/]+)$/.exec(path)?.[1];
  return section && Object.hasOwn(settings, section) ? settings[section] : "Workspace";
}

// 기능 : 새 문서의 default 이력 키도 경로별로 구분해 다른 URL의 스크롤을 복원하지 않는다.
function scrollHistoryKey(location: { pathname: string; search: string; key: string }) { return `${location.pathname}${location.search}:${location.key}`; }

// 기능 : 공개·내부 경계에 공통으로 이동 초점과 실제 브라우저 스크롤 이력을 관리한다.
export function RouteFrame({ companyHistoryRouter }: { companyHistoryRouter: CompanyHistoryRouter }) {
  useCompanyHistory(companyHistoryRouter);
  const { pathname, key } = useLocation();
  const matches = useMatches(); const leaf = matches.at(-1);
  const identify = (leaf?.handle as { focusIdentity?: (params: Readonly<Record<string, string | undefined>>) => string } | undefined)?.focusIdentity;
  const focusIdentity = identify && leaf ? identify(leaf.params) : null; const priorIdentity = useRef<string | null>(null);
  const notFound = matches.some(match => (match.handle as { notFound?: boolean } | undefined)?.notFound);
  const recoveryEntry = notFound ? key : null;
  const { state: preview } = usePreviewEnvironment();
  const recoveryRevision = notFound ? preview.revision : null;
  const { store: auth } = useMockAuth();
  // 기능 : 실제 경로 이탈 때만 미활성 이메일 도전을 폐기해 StrictMode 효과 재연결과 구분한다.
  useEffect(function releaseEmailChallenge() { if (pathname !== "/verify-email" && auth.getSnapshot().emailChallenge) auth.cancelEmailChallenge(); if (!/^\/two-factor\/*$/i.test(pathname) && auth.getSnapshot().twoFactor) auth.cancelFactor(); if (!/^\/password\/(?:reset|new)\/*$/i.test(pathname) && auth.getSnapshot().resetChallenge?.status !== "used" && auth.getSnapshot().resetChallenge) auth.cancelReset(); }, [pathname, auth]);
  // 기능 : 경로 제목을 갱신하고 명시된 같은 문서의 주소 복구·열린 모달은 초점을 보존한다.
  useEffect(function focusRouteContent() {
    const sameDocument = focusIdentity !== null && priorIdentity.current === focusIdentity; priorIdentity.current = focusIdentity;
    const internal = workspaceTitle(pathname);
    const companyTitle = companyRoutes.find(route => route.path === companyPath(pathname))?.title;
    const authTitle = /^\/onboarding\/*$/i.test(pathname) ? "Business setup" : /^\/login\/*$/i.test(pathname) ? "Log in" : /^\/two-factor\/*$/i.test(pathname) ? "Two-factor login" : /^\/password\/reset\/*$/i.test(pathname) ? "Reset Your Password" : /^\/password\/new\/*$/i.test(pathname) ? "New Password" : /^\/verify-email\/request\/*$/i.test(pathname) ? "Resend Verification Email" : undefined;
    // 이유 : 인증·초대 경계가 대신 표시되면 와일드카드 경로라도 404 제목으로 확정하지 않는다.
    const renderedNotFound = notFound && document.getElementById("main-content")?.matches(".public-not-found, .app-not-found");
    document.title = renderedNotFound ? "Page Not Found | Bonsai" : internal ? `${internal} | Bonsai` : `${authTitle ?? companyTitle ?? [...introductionRoutes, ...commercialRoutes, ...contentRoutes, ...templateRoutes, { path: "/invoice-generator", title: "Invoice Generator" }, { path: "/help", title: "Help Center" }, { path: "/support", title: "Contact Us" }].find(route => route.path === pathname)?.title ?? "OneHand CRM"} · Bonsai UI preview`;
    if (!sameDocument && !document.querySelector("dialog[open]")) document.querySelector<HTMLElement>("#main-content")?.focus({ preventScroll: true });
  }, [pathname, notFound, recoveryEntry, recoveryRevision, focusIdentity]);
  return <><a className="skip-link" href="#main-content">Skip to content</a><Outlet /><ScrollRestoration storageKey="onehand.preview.scroll" getKey={scrollHistoryKey} /></>;
}
