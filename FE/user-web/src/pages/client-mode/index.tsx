import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import type { ChangeEvent } from "react";
import { SettingsNavigation, AccountNavigation } from "@/features/company-settings";
import { ClientModePanel, useClientMode, type ClientModeScenario } from "@/features/account-settings";
import "@/styles/company-settings.css";
import "@/styles/client-mode.css";

const unsupported = ["accountId", "userId", "workspaceId", "mode", "plan"];
// 기능 : 본인 전용 설정 경로와 조회 시나리오를 조합하고 이력·문맥별 안내 초안을 폐기한다.
export function ClientModePage() {
  const location = useLocation(), navigate = useNavigate();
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
  // 기능 : 이전 방문의 시나리오 선택을 차단하고 같은 선택의 no-op을 유지한다.
  function changeScenario(event: ChangeEvent<HTMLSelectElement>) { if (entry.isCurrent()) mode.store.setScenario(event.target.value as ClientModeScenario); }
  return <section className="company-settings client-mode-settings"><SettingsNavigation/><div className="company-settings-layout" ref={layout}><AccountNavigation/>{invalid ? <div className="company-settings-panel company-read-state" role="alert"><h2>Invalid Client Mode URL</h2><p>Client Mode shows your current account. Account selectors and mode or plan overrides are not supported in this URL.</p><button type="button" onClick={recoverUrl}>Return to your Client Mode</button></div> : <ClientModePanel key={entry.key} mode={mode}/>}</div>
    <details className="company-tools"><summary>Local Client Mode scenarios</summary><p>This is a read-only Contractor sample for your account. The Business gate does not change modes, subscriptions, roles or Client Portal access.</p><label>Client Mode scenario<select value={mode.scenario} onChange={changeScenario}>{["normal", "slow", "read-error", "missing", "denied"].map(value => <option key={value}>{value}</option>)}</select></label></details>
  </section>;
}
// 기능 : 기존 placeholder 주소를 본인 설정 정본으로 옮기되 query/hash/state는 보존한다.
export function ClientModeRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/client-mode", search: location.search, hash: location.hash }} state={location.state}/>; }
