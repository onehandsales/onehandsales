import { createContext, useContext, useSyncExternalStore } from "react";
import type { ProposalStore } from "../model/proposal-types";
export const ProposalContext=createContext<ProposalStore|null>(null);
// 기능 : 앱에 주입된 제안서 저장소와 변경 버전을 소비한다.
export function useProposalStore(){const store=useContext(ProposalContext);if(!store)throw new Error("ProposalProvider is required");return {store,state:useSyncExternalStore(store.subscribe,store.getSnapshot)};}
