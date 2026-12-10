import { useLocale } from "@/lib/i18n/use-locale";
import { useLocation, useNavigate, Link } from "react-router-dom";
import type { ReactNode, MouseEvent } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useDashboardEntry } from "../hooks/use-dashboard-entry";
// 기능 : 대시보드 상세·생성 연결에 현재 query·hash·state와 사용자 복귀 문맥을 보존한다.
export function DashboardLink({ to, children, state = {}, current, ...props }: { to: string; children: ReactNode; state?: Record<string, unknown>; current?: () => boolean; className?: string; "aria-label"?: string }) {
  const entry = useDashboardEntry(); const location = useLocation(); const { state: preview } = usePreviewEnvironment();
  // 기능 : 실제 이력·범위 변경 뒤 이전 상세/빠른 생성 링크를 무효화한다.
  function open(event: MouseEvent<HTMLAnchorElement>) { if (!entry.isCurrent() || current && !current()) event.preventDefault(); }
  return <Link onClick={open} to={to} {...props} state={{ ...state, dashboardOrigin: { actorId: preview.session?.id, workspaceId: preview.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{children}</Link>;
}
// 기능 : 같은 사용자·작업공간의 대시보드 별칭을 표준 경로로 되돌리고 확정 조회 문맥을 보존한다.
export function DashboardReturn() {
  const { t } = useLocale();
  const entry = useDashboardEntry(); const location = useLocation(); const navigate = useNavigate(); const { state } = usePreviewEnvironment(); const origin = location.state?.dashboardOrigin;
  if (!origin || origin.actorId !== state.session?.id || origin.workspaceId !== state.workspaceId || typeof origin.pathname !== "string" || !/^\/app\/*$/i.test(origin.pathname) || typeof origin.search !== "string" || typeof origin.hash !== "string") return null;
  // 기능 : 현재 방문에서만 저장한 대시보드 출발 문맥으로 복귀한다.
  function back() { if (entry.isCurrent()) void navigate({ pathname: "/app", search: origin.search, hash: origin.hash }, { state: origin.state }); }
  return <button className="search-return" onClick={back}>{t({ key: "dash.return" })}</button>;
}
