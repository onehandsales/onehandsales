import { ReferralLink } from "@/features/referral";
import { usePreviewEnvironment } from "@/features/preview";
import { invitationAccess } from "@/features/preview";
import { Link, useLocation } from "react-router-dom";
import { appNavigation, appSidebarActions } from "./navigation";

// 기능 : 원본 메뉴·접근 이름과 추천 진입의 출발 문맥을 유지하며 초대 범위에 맞게 탐색을 제공한다.
export function AppSidebar({ collapsed = false, onToggle, mobile = false }: { collapsed?: boolean; onToggle?: () => void; mobile?: boolean }) {
  const { state } = usePreviewEnvironment(); const invited = !!invitationAccess(state);
  // 이유 : 메뉴 선택 비교에서만 정적 경로의 별칭을 허용하며 주소·객체 ID는 다시 쓰지 않는다.
  const pathForSelection = useLocation().pathname.toLowerCase().replace(/\/+$/, "");
  const groups = invited ? [{ label: "", items: appNavigation.flatMap(group => group.items).filter(item => ["Projects", "Tasks"].includes(item.name)).map(item => ({ ...item, path: item.name === "Projects" ? "/app/projects" : "/app/tasks" })) }] : appNavigation;
  return <div className={`app-sidebar${collapsed ? " is-collapsed" : ""}${mobile ? " is-mobile" : ""}`}>
    {!mobile && <div className="app-sidebar-brand">{collapsed ? <button type="button" title="Expand sidebar" aria-label="Expand sidebar" aria-expanded={false} onClick={onToggle}><img src="/bonsai-auth/symbol.png" alt="" /></button> : <><Link to="/app" aria-label="Bonsai workspace"><img src="/bonsai-auth/logo.png" alt="bonsai" /></Link><button type="button" aria-label="Collapse sidebar" aria-expanded={true} onClick={onToggle}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5h9M12 19h9M21 12H3m5-5-5 5 5 5" /></svg></button></>}</div>}
    <nav aria-label="Workspace navigation">{groups.map(group => <div className="app-nav-group" key={group.label}>{group.label && <p className="app-nav-label">{group.label}</p>}{group.items.map(({ name, path, Icon }) => <Link key={path} to={path} className={pathForSelection === path || (path !== "/app" && pathForSelection.startsWith(path + "/")) ? "active" : undefined} aria-current={pathForSelection === path || (path !== "/app" && pathForSelection.startsWith(path + "/")) ? "page" : undefined} aria-label={name} title={collapsed ? name : undefined}><Icon size={18} aria-hidden="true" /><span>{name}</span></Link>)}</div>)}</nav>
    {!invited && <div className="app-sidebar-bottom">{appSidebarActions.map(({ name, path, Icon }) => path === "/app/referral" ? <ReferralLink key={path} title={collapsed ? name : undefined}><Icon size={19} aria-hidden="true" /><span>{name}</span></ReferralLink> : <Link key={path} to={path} aria-label={name} title={collapsed ? name : undefined}><Icon size={19} aria-hidden="true" /><span>{name}</span></Link>)}</div>}
  </div>;
}
