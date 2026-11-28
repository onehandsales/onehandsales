import { createContext, useContext, useSyncExternalStore } from "react";
import type { SchedulingStore } from "./create-scheduling-store";
export const SchedulingContext = createContext<SchedulingStore | null>(null);
// 기능 : 예약 원본 공급자와 저장·장애 버전을 구독한다.
export function useSchedulingStore() { const store = useContext(SchedulingContext); if (!store) throw new Error("SchedulingProvider is required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
