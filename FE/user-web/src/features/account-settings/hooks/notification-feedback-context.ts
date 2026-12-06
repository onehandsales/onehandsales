import { createContext, useContext } from "react";
export const NotificationFeedbackContext = createContext<{ prepare(): string | null; consume(token: string): boolean } | null>(null);
// 기능 : 알림 저장 화면과 프로필 복귀 화면만 일회성 UI 안내를 공유한다.
export function useNotificationFeedback() { const feedback = useContext(NotificationFeedbackContext); if (!feedback) throw new Error("Notification feedback provider is missing"); return feedback; }
