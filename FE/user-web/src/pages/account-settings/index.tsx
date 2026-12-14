import "@/styles/workspace-settings.css";
import { NotificationForm } from "@/features/account-settings/components/notification-form";
import { ProfileForm } from "@/features/account-settings/components/profile-form";
import { useNotificationStore } from "@/features/account-settings/data/notification-context";
import { useProfileStore } from "@/features/account-settings/data/profile-context";
import { AccountNavigation,SettingsNavigation } from "@/features/company-settings";
import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/account-settings.css";
import "@/styles/company-settings.css";
import { Navigate,useLocation } from "react-router-dom";
// 기능 : 개인 설정의 이력·사용자·접근 문맥 수명을 정하고 회사 설정과 분리한다.
export function ProfileSettingsPage() {
  const location = useLocation(); const { state: preview } = usePreviewEnvironment(); const { state } = useProfileStore();
  return <section className="company-settings workspace-settings personal-settings"><SettingsNavigation/><div className="company-settings-layout"><AccountNavigation/><ProfileForm key={`${location.key}/${preview.revision}/${state.scenario}`}/></div></section>;
}

// 기능 : 알림 페이지의 이력·사용자·시나리오별 초안을 분리하고 기존 설정 탐색을 재사용한다.
export function NotificationSettingsPage() {
  const location = useLocation(), { state: preview } = usePreviewEnvironment(), { state } = useNotificationStore();
  return <section className="company-settings workspace-settings personal-settings"><SettingsNavigation/><div className="company-settings-layout"><AccountNavigation/><NotificationForm key={`${location.key}/${preview.revision}/${state.scenario}`}/></div></section>;
}
// 기능 : 기존 탐색 링크의 query/hash/state를 보존해 실제 알림 편집 경로로 복구한다.
export function NotificationSettingsRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/notifications", search: location.search, hash: location.hash }} state={location.state}/>; }
