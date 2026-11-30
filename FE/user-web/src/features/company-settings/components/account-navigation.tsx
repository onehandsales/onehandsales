import { Link, useLocation } from "react-router-dom";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
const links = [["Profile Settings", "/app/settings/profile"], ["Company Settings", "/app/settings/company"], ["Default Client Messages Settings", "/app/pending/client-messages"], ["Notifications & Alerts", "/app/settings/notifications"], ["Client Portal", "/app/clients?tab=portal"], ["Client Mode", "/app/pending/client-mode"], ["Two-Factor Authentication", "/app/pending/security"]] as const;
// 기능 : 개인·회사 설정 진입을 연결하고 확정되지 않은 기능은 기존 미지원 경계로 보낸다.
export function AccountNavigation() {
  const location = useLocation(); const { state } = usePreviewEnvironment(); const invited = invitationAccess(state);
  return <nav className="company-account-nav" aria-label="Account settings">{links.filter(([, path]) => !invited || ["/app/settings/profile", "/app/settings/notifications"].includes(path)).map(([name, path]) => {
    const [pathname, query] = path.split("?"); const search = new URLSearchParams(location.search); if (query) new URLSearchParams(query).forEach((value, key) => search.set(key, value));
    return <Link key={path} aria-current={location.pathname === pathname ? "page" : undefined} to={{ pathname, search: search.toString(), hash: location.hash }} state={location.state}>{name}</Link>;
  })}</nav>;
}
