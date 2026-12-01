import { createContext, useContext, useSyncExternalStore } from "react";
import type { SubscriptionStore } from "../model/subscription";
export const SubscriptionContext = createContext<SubscriptionStore | null>(null);
// 기능 : 제품 구독 전용 데이터 경계를 소비한다.
export function useSubscriptionStore() { const store = useContext(SubscriptionContext); if (!store) throw new Error("Subscription provider missing"); const state = useSyncExternalStore(store.subscribe, store.getSnapshot); return { store, state }; }
