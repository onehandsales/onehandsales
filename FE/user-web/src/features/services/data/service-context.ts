import { createContext, useContext, useSyncExternalStore } from "react";
import type { ServiceStore } from "../model/service-types";
export const ServiceContext = createContext<ServiceStore | null>(null);
// 기능 : 공급자에 주입한 서비스 원본과 변경 버전을 구독한다.
export function useServiceStore() { const store = useContext(ServiceContext); if (!store) throw new Error("ServiceProvider is required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
