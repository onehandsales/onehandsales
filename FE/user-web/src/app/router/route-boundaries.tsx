import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import { AccountMenu, useMockAuth, type AuthEntrySource } from "@/features/mock-auth";
import { invitationAccess,usePreviewEnvironment } from "@/features/preview";
import { Link,Navigate,Outlet,useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
import "@/styles/not-found.css";
import { QueryScope } from "../providers/query-scope";

// 기능 : 기존 내부 별칭을 교체할 때 조회 조건·해시·복귀 상태를 그대로 전달한다.
export function WorkspaceAlias({ pathname }: { pathname: "/app/clients" | "/app/projects" | "/app/tasks" | "/app/settings/team" }) {
  const location = useLocation();
  return <Navigate replace to={{ pathname, search: location.search, hash: location.hash }} state={location.state} />;
}

// 기능 : 초대의 기존 허용 주소만 정규화하고 프로젝트 ID의 대소문자·인코딩은 보존한다.
function invitedWorkspacePath(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, ""); const lower = path.toLowerCase();
  if (lower === "/app" || lower === "/app/pending/projects") return "/app/projects";
  if (lower === "/app/pending/tasks") return "/app/tasks";
  if (["/app/projects", "/app/tasks", "/app/settings/profile", "/app/settings/notifications", "/app/settings/client-mode", "/app/pending/notifications", "/app/pending/client-mode", "/app/pending/time-tracking"].includes(lower)) return lower;
  const project = /^\/app\/projects\/([^/]+)$/i.exec(path);
  return project ? `/app/projects/${project[1]}` : null;
}

// 기능 : 내부 세션·초대 권한과 라우터의 주소 표기를 일치시키고 G76 종료는 빈 로그인으로 보낸다.
export function WorkspaceBoundary({ entrySource }: { entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const { state } = usePreviewEnvironment();
  const { store, state: auth } = useMockAuth();
  const location = useLocation();
  if (!state.session) return <Navigate replace to={auth.loginVariant === "account-confirmation" ? "/login" : "/login?returnTo=" + encodeURIComponent(location.pathname + location.search + location.hash)} />;
  if (!state.workspaceId) return <main className="page-content" id="main-content" tabIndex={-1}>
    <h1>{t({ key: "team.noWorkspace" })}</h1><p>{t({ key: "team.noWorkspaceHint" })}</p>
    <AccountMenu entrySource={entrySource} />
  </main>;
  if (!invitationAccess(state) && !store.getAccount(state.session.id)?.setupComplete) return <Navigate replace to={"/onboarding?returnTo=" + encodeURIComponent(location.pathname + location.search + location.hash)} state={location.state} />;
  if (invitationAccess(state)) {
    const pathname = invitedWorkspacePath(location.pathname);
    if (!pathname) return <main className="page-content" id="main-content" tabIndex={-1}><h1>{t({ key: "recovery.restricted" })}</h1><p>{t({ key: "recovery.restrictedMessage" })}</p><Link to="/app/projects">{t({ key: "recovery.projects" })}</Link></main>;
    if (pathname !== location.pathname) return <Navigate replace to={{ pathname, search: location.search, hash: location.hash }} state={location.state} />;
  }
  return <Outlet />;
}

// 기능 : 앱 메뉴의 수명과 분리해 인증 차수가 바뀔 때 내부 조회·편집만 폐기한다.
export function WorkspaceContentScope() { const { state } = usePreviewEnvironment(); return <QueryScope key={state.revision}><Outlet /></QueryScope>; }

// 기능 : 공유 조회 캐시를 내부 세션 전환과 분리해 공개 링크 수명을 유지한다.
export function SharedBoundary() { return <QueryScope><Outlet /></QueryScope>; }

// 기능 : 렌더링 실패를 일반 목 조회 오류와 구분하고 수동 복구 경로를 제공한다.
export function RouteFailure() {
  const { t } = useLocale();
  const main = useRef<HTMLElement>(null);
  const title = t({ key: "route.failure" });
  // 기능 : 화면 오류가 열린 직후 복구 안내에 초점을 둔다.
  useEffect(function focusRecovery() { main.current?.focus({ preventScroll: true }); }, []);
  // 기능 : 언어를 바꾸면 오류 문서 제목만 현재 언어로 갱신한다.
  useEffect(function nameRecovery() { document.title = title + " | OneHand CRM"; }, [title]);
  return (
    <main id="main-content" ref={main} tabIndex={-1} className="route-failure">
      <div>
        <h1>{title}</h1>
        <div className="route-failure-actions">
          <a className="button button--primary" href="/">{t({ key: "route.reload" })}</a>
          <LanguageSelector />
        </div>
      </div>
    </main>
  );
}
