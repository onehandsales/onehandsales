import { useLocale } from "@/lib/i18n/use-locale";
import { useCompanyEntry } from "../hooks/use-company-entry";
import { Link, useLocation } from "react-router-dom";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
const links = [["Profile Settings", "/app/settings/profile"], ["Company Settings", "/app/settings/company"], ["Default Client Messages Settings", "/app/pending/client-messages"], ["Notifications & Alerts", "/app/settings/notifications"], ["Client Portal", "/app/clients?tab=portal"], ["Client Mode", "/app/settings/client-mode"], ["Two-Factor Authentication", "/app/pending/security"]] as const;
const labelKeys = {"Profile Settings": "settings.profile", "Company Settings": "settings.company", "Default Client Messages Settings": "settings.clientMessages", "Notifications & Alerts": "settings.notifications", "Client Portal": "settings.portal", "Client Mode": "settings.clientMode", "Two-Factor Authentication": "settings.twoFactor"} as const;
// 기능 : 본인 프로필·알림·모드 안내와 회사 설정을 구분해 복귀 문맥을 보존한다.
export function AccountNavigation() {
  const { t } = useLocale();
  const entry = useCompanyEntry(); const location = useLocation(); const { state } = usePreviewEnvironment(); const invited = invitationAccess(state);
  return <nav className="company-account-nav" aria-label={t({ key: "settings.accountNav" })}>{links.filter(([, path]) => !invited || ["/app/settings/profile", "/app/settings/notifications", "/app/settings/client-mode"].includes(path)).map(([name, path]) => {
    const [pathname, query] = path.split("?"); const search = new URLSearchParams(location.search); if (query) new URLSearchParams(query).forEach((value, key) => search.set(key, value));
    return <Link onClick={event => { if (!entry.isCurrent()) event.preventDefault(); }} key={path} aria-current={location.pathname === pathname ? "page" : undefined} to={{ pathname, search: search.toString(), hash: location.hash }} state={location.state}>{t({ key: labelKeys[name] })}</Link>;
  })}</nav>;
}
