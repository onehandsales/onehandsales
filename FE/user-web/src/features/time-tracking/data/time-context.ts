import { createContext, useContext, useSyncExternalStore } from "react";
import type { TimeStore } from "../model/time-types";
export const TimeContext = createContext<TimeStore | null>(null);
// 기능 : 전역·작업 타이머가 동일한 실행 원본을 구독한다.
export function useTimeStore() { const store = useContext(TimeContext); if (!store) throw new Error("TimeProvider is required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
