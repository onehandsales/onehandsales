import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import type { ChangeEvent } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { SettingsNavigation, AccountNavigation } from "@/features/company-settings";
import { ClientModePanel, useClientModeStore, type ClientModeScenario } from "@/features/account-settings";
import "@/styles/company-settings.css";
import "@/styles/client-mode.css";

const unsupported = ["accountId", "userId", "workspaceId", "mode", "plan"];
// 기능 : 본인 전용 설정 경로와 조회 시나리오를 조합하고 이력·문맥별 안내 초안을 폐기한다.
export function ClientModePage() {
  const location = useLocation(), navigate = useNavigate(); const { state: preview } = usePreviewEnvironment(), { store, state } = useClientModeStore();
  const layout = useRef<HTMLDivElement>(null), recovery = useRef<Element | null>(null);
  const search = new URLSearchParams(location.search), invalid = unsupported.some(key => search.has(key));
  // 기능 : 명시적 URL 복구로 제거된 버튼의 초점을 제목으로 한 번만 복귀한다.
  useEffect(function recoverUrlFocus() {
    if (!invalid && recovery.current) { const origin = recovery.current; recovery.current = null; if (document.activeElement === origin || document.activeElement === document.body) layout.current?.querySelector<HTMLElement>("h2")?.focus(); }
  }, [invalid]);
  // 기능 : 지원하지 않는 대상/모드 URL 입력만 제거하고 나머지 복귀 문맥은 보존한다.
  function recoverUrl() { recovery.current = document.activeElement; unsupported.forEach(key => search.delete(key)); void navigate({ pathname: "/app/settings/client-mode", search: search.toString(), hash: location.hash }, { replace: true, state: location.state }); }
  // 기능 : 명시적인 로컬 조회 시나리오만 변경하고 이전 게이트를 폐기한다.
  function changeScenario(event: ChangeEvent<HTMLSelectElement>) { store.setScenario(event.target.value as ClientModeScenario); }
  return <section className="company-settings client-mode-settings"><SettingsNavigation/><div className="company-settings-layout" ref={layout}><AccountNavigation/>{invalid ? <div className="company-settings-panel company-read-state" role="alert"><h2>Invalid Client Mode URL</h2><p>Client Mode shows your current account. Account selectors and mode or plan overrides are not supported in this URL.</p><button type="button" onClick={recoverUrl}>Return to your Client Mode</button></div> : <ClientModePanel key={`${location.key}/${preview.revision}/${state.scenario}`}/>}</div>
    <details className="company-tools"><summary>Local Client Mode scenarios</summary><p>This is a read-only Contractor sample for your account. The Business gate does not change modes, subscriptions, roles or Client Portal access.</p><label>Client Mode scenario<select value={state.scenario} onChange={changeScenario}>{["normal", "slow", "read-error", "missing", "denied"].map(value => <option key={value}>{value}</option>)}</select></label></details>
  </section>;
}
// 기능 : 기존 placeholder 주소를 본인 설정 정본으로 옮기되 query/hash/state는 보존한다.
export function ClientModeRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/client-mode", search: location.search, hash: location.hash }} state={location.state}/>; }
