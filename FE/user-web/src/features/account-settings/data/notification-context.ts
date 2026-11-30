import { createContext, useContext, useSyncExternalStore } from "react";
import type { NotificationStore } from "../model/notification-types";
export const NotificationContext = createContext<NotificationStore | null>(null);
// 기능 : 알림 선호와 모의 브라우저 권한의 독립 저장소를 소비한다.
export function useNotificationStore() { const store = useContext(NotificationContext); if (!store) throw new Error("Notification provider is missing"); const state = useSyncExternalStore(store.subscribe, store.getSnapshot); return { store, state }; }
