import { createContext, useContext, useSyncExternalStore } from "react";
import type { PortalStore } from "../model/portal-types";
export const PortalContext = createContext<PortalStore | null>(null);
// 기능 : 포털 설정 저장소와 시나리오 구독을 같은 관리자 기능에서 공유한다.
export function usePortalStore() { const store = useContext(PortalContext); if (!store) throw new Error("Portal provider is missing"); const state = useSyncExternalStore(store.subscribe, store.getSnapshot); return { store, state }; }
