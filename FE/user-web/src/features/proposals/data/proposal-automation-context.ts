import { createContext, useContext, useSyncExternalStore } from "react";
import type { ProposalAutomationStore } from "./create-proposal-automation-store";
export const ProposalAutomationContext = createContext<ProposalAutomationStore | null>(null);
// 기능 : 앱 공급자에 조립한 문서 자동화 저장소와 조회 버전을 소비한다.
export function useAutomationStore() {
  const store = useContext(ProposalAutomationContext);
  if (!store) throw new Error("ProposalAutomationProvider is required");
  return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) };
}
