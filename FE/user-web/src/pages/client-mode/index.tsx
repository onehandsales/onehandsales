import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/workspace-settings.css";
import { useLocale } from "@/lib/i18n/use-locale";
import { ClientModePanel,useClientMode } from "@/features/account-settings";
import { AccountNavigation,SettingsNavigation } from "@/features/company-settings";
import "@/styles/client-mode.css";
import "@/styles/company-settings.css";
import { useEffect,useRef } from "react";
import { Navigate,useLocation,useNavigate } from "react-router-dom";

const unsupported = ["accountId", "userId", "workspaceId", "mode", "plan"];
// 기능 : 본인 전용 설정 경로와 조회 시나리오를 조합하고 이력·문맥별 안내 초안을 폐기한다.
export function ClientModePage() {
  const { t } = useLocale();
  const location = useLocation(), navigate = useNavigate();
  const { state } = usePreviewEnvironment();
  const search = new URLSearchParams(location.search), invalid = unsupported.some(key => search.has(key));
  const mode = useClientMode(!invalid), { entry } = mode;
  const layout = useRef<HTMLDivElement>(null), recovery = useRef<{ key: string; revision: number; context: number; origin: Element | null } | null>(null);
  // 기능 : 명시적 복구가 도착한 같은 문맥에서만 제목 초점을 한 번 복귀한다.
  useEffect(function recoverUrlFocus() {
    const pending = recovery.current; if (!pending) return;
    recovery.current = null;
    if (!invalid && entry.isCurrent() && pending.key === location.key && pending.revision === entry.lifetime.revision && pending.context === entry.lifetime.context && (document.activeElement === pending.origin || document.activeElement === document.body)) layout.current?.querySelector<HTMLElement>(".client-mode-panel h2")?.focus();
  }, [invalid, location.key, entry]);
  // 기능 : 현재 오류 방문의 예약 키만 제거하고 다른 query/hash/state를 보존한다.
  function recoverUrl() {
    if (!entry.isCurrent() || !invalid) return;
    const origin = document.activeElement; unsupported.forEach(key => search.delete(key));
    void navigate({ pathname: "/app/settings/client-mode", search: search.toString(), hash: location.hash }, { replace: true, state: location.state });
    recovery.current = { key: entry.source.getKey(), revision: entry.lifetime.revision, context: entry.lifetime.context, origin };
  }
  return <section className="company-settings workspace-settings client-mode-settings"><SettingsNavigation/><div className="company-settings-layout" ref={layout}><AccountNavigation/>{invalid ? <div className="company-settings-panel company-read-state" role="alert"><h2>{t({ key: "personal.modeInvalidTitle" })}</h2><p>{t({ key: "personal.modeInvalidLink" })}</p><button type="button" onClick={recoverUrl}>{t({ key: "personal.modeReturn" })}</button></div> : <ClientModePanel key={entry.key} mode={mode} limited={state.session?.role !== "owner"}/>}</div>

  </section>;
}
// 기능 : 기존 placeholder 주소를 본인 설정 정본으로 옮기되 query/hash/state는 보존한다.
export function ClientModeRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/client-mode", search: location.search, hash: location.hash }} state={location.state}/>; }
