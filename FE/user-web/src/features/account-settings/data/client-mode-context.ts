import { createContext, useContext, useSyncExternalStore } from "react";
import type { ClientModeStore } from "../model/client-mode-types";
export const ClientModeContext = createContext<ClientModeStore | null>(null);
// 기능 : 앱에서 선택한 읽기 전용 Client Mode 데이터 경계를 소비한다.
export function useClientModeStore() {
  const store = useContext(ClientModeContext); if (!store) throw new Error("Client Mode provider is missing");
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot); return { store, state };
}
