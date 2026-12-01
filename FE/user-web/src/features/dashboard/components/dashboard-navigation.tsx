import { useLocation, useNavigate, Link } from "react-router-dom";
import type { ReactNode } from "react";
import { usePreviewEnvironment } from "@/features/preview";
// 기능 : 대시보드 상세·생성 연결에 현재 query·hash·state와 사용자 복귀 문맥을 보존한다.
export function DashboardLink({ to, children, state = {}, ...props }: { to: string; children: ReactNode; state?: Record<string, unknown>; className?: string; "aria-label"?: string }) {
  const location = useLocation(); const { state: preview } = usePreviewEnvironment();
  return <Link to={to} {...props} state={{ ...state, dashboardOrigin: { actorId: preview.session?.id, workspaceId: preview.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{children}</Link>;
}
// 기능 : 같은 사용자·작업공간의 대시보드 별칭을 표준 경로로 되돌리고 확정 조회 문맥을 보존한다.
export function DashboardReturn() {
  const location = useLocation(); const navigate = useNavigate(); const { state } = usePreviewEnvironment(); const origin = location.state?.dashboardOrigin;
  if (!origin || origin.actorId !== state.session?.id || origin.workspaceId !== state.workspaceId || typeof origin.pathname !== "string" || !/^\/app\/*$/i.test(origin.pathname) || typeof origin.search !== "string" || typeof origin.hash !== "string") return null;
  return <button className="search-return" onClick={() => void navigate({ pathname: "/app", search: origin.search, hash: origin.hash }, { state: origin.state })}>Back to dashboard</button>;
}
