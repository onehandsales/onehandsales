import { useLocale } from "@/lib/i18n/use-locale";
import { ReferralLink } from "@/features/referral";
import { usePreviewEnvironment, invitationAccess } from "@/features/preview";
import { Link, useLocation } from "react-router-dom";
import { appNavigation, workspaceActions } from "./navigation";

// 기능 : PC 사이드 메뉴와 좁은 화면의 모달에 역할별 업무 목적지와 현재 위치를 제공한다.
export function WorkspaceMenu({ sidebar = false }: { sidebar?: boolean }) {
  const { t } = useLocale();
  const { state } = usePreviewEnvironment();
  const invited = !!invitationAccess(state);
  const current = useLocation().pathname.toLowerCase().replace(/\/+$/, "");

  return (
    <div className="workspace-menu">
      <nav className={sidebar ? "app-primary-nav" : undefined} aria-label={t({ key: sidebar ? "nav.workspace" : "workspace.all" })}>
        {appNavigation.map(group => {
          const items = group.items.filter(item => !invited || ["Projects", "Tasks"].includes(item.name));
          return items.length > 0 && (
            <section key={group.labelKey}>
              <h2>{t({ key: group.labelKey })}</h2>
              <div>
                {items.map(({ path, labelKey, Icon }) => (
                  <Link
                    key={path}
                    to={path}
                    aria-label={t({ key: labelKey })}
                    aria-current={current === path || (path !== "/app" && current.startsWith(path + "/")) ? "page" : undefined}
                  >
                    <Icon className="ui-icon" aria-hidden="true" />
                    <span>{t({ key: labelKey })}</span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </nav>
      {!invited && (
        <div className="workspace-menu-footer">
          {workspaceActions.map(({ path, labelKey, Icon }) => path === "/app/referral" ? (
            <ReferralLink key={path} label={t({ key: labelKey })}><Icon className="ui-icon" aria-hidden="true" /><span>{t({ key: labelKey })}</span></ReferralLink>
          ) : (
            <Link key={path} to={path}><Icon className="ui-icon" aria-hidden="true" /><span>{t({ key: labelKey })}</span></Link>
          ))}
        </div>
      )}
    </div>
  );
}
