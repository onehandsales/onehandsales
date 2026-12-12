import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import { routeTitleKey } from "./route-title";
import { useMockAuth } from "@/features/mock-auth";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
import { useCompanyHistory,type CompanyHistoryRouter } from "@/features/public-company";
import { useEffect,useRef } from "react";
import { Outlet,ScrollRestoration,useLocation,useMatches } from "react-router-dom";

// 기능 : 새 문서의 default 이력 키도 경로별로 구분해 다른 URL의 스크롤을 복원하지 않는다.
function scrollHistoryKey(location: { pathname: string; search: string; key: string }) { return `${location.pathname}${location.search}:${location.key}`; }

// 기능 : 공개·내부 경계에 공통으로 이동 초점과 실제 브라우저 스크롤 이력을 관리한다.
export function RouteFrame({ companyHistoryRouter }: { companyHistoryRouter: CompanyHistoryRouter }) {
  useCompanyHistory(companyHistoryRouter);
  const { t } = useLocale();
  const { pathname, key } = useLocation();
  const matches = useMatches();
  const workspaceShell = matches.some(match => (match.handle as { workspaceShell?: boolean } | undefined)?.workspaceShell); const leaf = matches.at(-1);
  const routeHandle = leaf?.handle as { hasLanguageSelector?: boolean | "workspace"; focusIdentity?: (params: Readonly<Record<string, string | undefined>>) => string } | undefined;
  const identify = routeHandle?.focusIdentity;
  const focusIdentity = identify && leaf ? identify(leaf.params) : null; const priorIdentity = useRef<string | null>(null);
  const notFound = matches.some(match => (match.handle as { notFound?: boolean } | undefined)?.notFound);
  const recoveryEntry = notFound ? key : null;
  const { state: preview } = usePreviewEnvironment();
  // 기능 : 독립 화면을 열 수 있는 작업공간에서만 그 화면의 언어 선택을 사용한다.
  const pageHasLanguage = routeHandle?.hasLanguageSelector === "workspace"
    ? Boolean(preview.workspaceId && !invitationAccess(preview))
    : matches.some(match => (match.handle as { hasLanguageSelector?: boolean } | undefined)?.hasLanguageSelector === true);
  const recoveryRevision = notFound ? preview.revision : null;
  const { store: auth } = useMockAuth();
  // 기능 : 실제 경로 이탈 때만 미활성 이메일 도전을 폐기해 StrictMode 효과 재연결과 구분한다.
  useEffect(function releaseEmailChallenge() { if (pathname !== "/verify-email" && auth.getSnapshot().emailChallenge) auth.cancelEmailChallenge(); if (!/^\/two-factor\/*$/i.test(pathname) && auth.getSnapshot().twoFactor) auth.cancelFactor(); if (!/^\/password\/(?:reset|new)\/*$/i.test(pathname) && auth.getSnapshot().resetChallenge?.status !== "used" && auth.getSnapshot().resetChallenge) auth.cancelReset(); }, [pathname, auth]);
  // 기능 : 언어 변경은 제목만 갱신하며 이동 초점·인증 challenge·스크롤 수명을 건드리지 않는다.
  useEffect(function updateDocumentTitle() {
    const renderedNotFound = Boolean(notFound && document.getElementById("main-content")?.matches(".public-not-found, .app-not-found"));
    const title = t({ key: routeTitleKey(pathname, renderedNotFound) });
    document.title = title === "OneHand CRM" ? title : title + " | OneHand CRM";
  }, [pathname, notFound, recoveryEntry, recoveryRevision, t]);
  // 기능 : 실제 경로 전환에서만 초점을 옮기고 같은 문서의 주소 복구·열린 모달을 보존한다.
  useEffect(function focusRouteContent() {
    const sameDocument = focusIdentity !== null && priorIdentity.current === focusIdentity; priorIdentity.current = focusIdentity;
    if (!sameDocument && !document.querySelector("dialog[open]")) document.querySelector<HTMLElement>("#main-content")?.focus({ preventScroll: true });
  }, [pathname, notFound, recoveryEntry, recoveryRevision, focusIdentity]);
  return <><a className="skip-link" href="#main-content">{t({ key: "navigation.skip" })}</a><Outlet />{!workspaceShell && !pageHasLanguage && !/^\/(?:login|signup|onboarding|two-factor|auth\/continue|verify-email(?:\/request)?|password\/(?:reset|new))\/*$/i.test(pathname) && <footer className="language-footer"><LanguageSelector /></footer>}<ScrollRestoration storageKey="onehand.preview.scroll" getKey={scrollHistoryKey} /></>;
}
