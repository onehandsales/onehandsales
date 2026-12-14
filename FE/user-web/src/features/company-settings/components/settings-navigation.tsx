import { useLocale } from "@/lib/i18n/use-locale";
import { useCompanyEntry } from "../hooks/use-company-entry";
import { Link, useLocation } from "react-router-dom";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
const sections = [["Account", "/app/settings/profile"], ["Branding", "/app/settings/branding"], ["Team", "/app/settings/team"], ["Integrations & Data", "/app/settings/integrations"], ["Subscription", "/app/settings/subscription"]] as const;
const labelKeys = {"Account": "settings.account", "Branding": "settings.branding", "Team": "account.team", "Integrations & Data": "settings.integrations", "Subscription": "account.subscription"} as const;
// 기능 : 설정의 현재 영역과 본인 접근 범위를 표시하고 왕복 query/hash/state를 보존한다.
export function SettingsNavigation() {
  const { t } = useLocale();
  const entry = useCompanyEntry(); const location = useLocation(); const { state } = usePreviewEnvironment(); const invited = invitationAccess(state);
  const account = ["/app/settings/profile", "/app/settings/company", "/app/settings/notifications", "/app/pending/notifications", "/app/pending/client-messages", "/app/pending/client-mode", "/app/settings/client-mode", "/app/pending/security"].includes(location.pathname);
  return <header className="company-settings-header"><h1>{t({ key: "account.settings" })}</h1><nav aria-label={t({ key: "settings.sections" })}>{sections.filter(([name]) => !invited || name === "Account").map(([name, path]) => <Link onClick={event => { if (!entry.isCurrent()) event.preventDefault(); }} key={path} aria-current={(name === "Account" ? account : location.pathname === path) ? "page" : undefined} to={{ pathname: path, search: location.search, hash: location.hash }} state={location.state}>{t({ key: labelKeys[name] })}</Link>)}</nav></header>;
}
