import { Navigate, useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { SettingsNavigation } from "@/features/company-settings";
import { AccountNavigation } from "@/features/company-settings";
import { ProfileForm } from "@/features/account-settings/components/profile-form";
import { useProfileStore } from "@/features/account-settings/data/profile-context";
import type { AccountScenario } from "@/features/account-settings/model/profile-types";
import { NotificationForm } from "@/features/account-settings/components/notification-form";
import { useNotificationStore } from "@/features/account-settings/data/notification-context";
import "@/styles/company-settings.css";
import "@/styles/account-settings.css";
// 기능 : 개인 설정의 이력·사용자·접근 문맥 수명을 정하고 회사 설정과 분리한다.
export function ProfileSettingsPage() {
  const location = useLocation(); const { state: preview } = usePreviewEnvironment(); const { store, state } = useProfileStore();
  return <section className="company-settings personal-settings"><SettingsNavigation/><div className="company-settings-layout"><AccountNavigation/><ProfileForm key={`${location.key}/${preview.revision}/${state.scenario}`}/></div><details className="company-tools"><summary>Local profile scenarios</summary><label>Profile scenario<select value={state.scenario} onChange={event => store.setScenario(event.target.value as AccountScenario)}>{["normal", "slow", "read-error", "save-error", "denied", "missing"].map(value => <option key={value}>{value}</option>)}</select></label></details></section>;
}

// 기능 : 알림 페이지의 이력·사용자·시나리오별 초안을 분리하고 기존 설정 탐색을 재사용한다.
export function NotificationSettingsPage() {
  const location = useLocation(), { state: preview } = usePreviewEnvironment(), { store, state } = useNotificationStore();
  return <section className="company-settings personal-settings"><SettingsNavigation/><div className="company-settings-layout"><AccountNavigation/><NotificationForm key={`${location.key}/${preview.revision}/${state.scenario}`}/></div><details className="company-tools"><summary>Local notification scenarios</summary><label>Notification scenario<select value={state.scenario} onChange={event => store.setScenario(event.target.value as AccountScenario)}>{["normal", "slow", "read-error", "save-error", "denied", "missing"].map(value => <option key={value}>{value}</option>)}</select></label></details></section>;
}
// 기능 : 기존 탐색 링크의 query/hash/state를 보존해 실제 알림 편집 경로로 복구한다.
export function NotificationSettingsRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/notifications", search: location.search, hash: location.hash }} state={location.state}/>; }
