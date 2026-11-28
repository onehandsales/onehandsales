import { createContext, useContext, useSyncExternalStore } from "react";
import type { ContractStore } from "../model/contract-types";
export const ContractContext = createContext<ContractStore | null>(null);
// 기능 : 앱이 조립한 계약 저장소와 조회 버전을 사용한다.
export function useContractStore() { const store = useContext(ContractContext); if (!store) throw new Error("ContractProvider is required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
