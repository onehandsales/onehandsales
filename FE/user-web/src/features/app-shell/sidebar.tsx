import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { ReferralLink } from "@/features/referral";
import { usePreviewEnvironment, invitationAccess } from "@/features/preview";
import { Link, useLocation } from "react-router-dom";
import { appNavigation, appSidebarActions } from "./navigation";

// 기능 : 기존 업무 목적지와 권한을 보존하면서 현재 언어의 간결한 탐색을 제공한다.
export function AppSidebar({ collapsed = false, onToggle, mobile = false }: { collapsed?: boolean; onToggle?: () => void; mobile?: boolean }) {
  const { t } = useLocale();
  const { state } = usePreviewEnvironment(); const invited = !!invitationAccess(state);
  // 이유 : 선택 비교만 정규화하며 실제 주소와 객체 ID는 변경하지 않는다.
  const pathForSelection = useLocation().pathname.toLowerCase().replace(/\/+$/, "");
  const groups = invited ? [{ label: "", items: appNavigation.flatMap(group => [...group.items]).filter(item => ["Projects", "Tasks"].includes(item.name)) }] : appNavigation;
  return <div className={`app-sidebar${collapsed ? " is-collapsed" : ""}${mobile ? " is-mobile" : ""}`}>
    {!mobile && <div className="app-sidebar-brand">
      {!collapsed && <Link to="/app" aria-label={t({ key: "nav.home" })}>OneHand<span>CRM</span></Link>}
      <button type="button" title={t({ key: collapsed ? "nav.expand" : "nav.collapse" })} aria-label={t({ key: collapsed ? "nav.expand" : "nav.collapse" })} aria-expanded={!collapsed} onClick={onToggle}>
        {collapsed ? <PanelLeftOpen className="ui-icon" aria-hidden="true" /> : <PanelLeftClose className="ui-icon" aria-hidden="true" />}
      </button>
    </div>}
    <nav aria-label={t({ key: "nav.workspace" })}>{groups.map(group => <div className="app-nav-group" key={group.label}>
      {group.label && <p className="app-nav-label">{t({ key: group.label === "Tools" ? "nav.tools" : "nav.finances" })}</p>}
      {group.items.map(({ labelKey, path, Icon }) => {
        const active = pathForSelection === path || (path !== "/app" && pathForSelection.startsWith(path + "/"));
        const label = t({ key: labelKey });
        return <Link key={path} to={path} className={active ? "active" : undefined} aria-current={active ? "page" : undefined} aria-label={label} title={collapsed ? label : undefined}><Icon className="ui-icon" aria-hidden="true" /><span>{label}</span></Link>;
      })}
    </div>)}</nav>
    {!invited && <div className="app-sidebar-bottom">{appSidebarActions.map(({ labelKey, path, Icon }) => {
      const label = t({ key: labelKey });
      return path === "/app/referral" ? <ReferralLink key={path} title={collapsed ? label : undefined} label={label}><Icon className="ui-icon" aria-hidden="true" /><span>{label}</span></ReferralLink> : <Link key={path} to={path} aria-label={label} title={collapsed ? label : undefined}><Icon className="ui-icon" aria-hidden="true" /><span>{label}</span></Link>;
    })}</div>}
  </div>;
}
