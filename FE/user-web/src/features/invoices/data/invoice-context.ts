import { createContext, useContext, useSyncExternalStore } from "react";
import type { InvoiceStore } from "../model/invoice-types";
export const InvoiceWorkspaceContext = createContext<InvoiceStore | null>(null);
// 기능 : 내부 청구서 저장소만 구독하여 공개 생성기 상태와 분리한다.
export function useInvoiceStore() { const store = useContext(InvoiceWorkspaceContext); if (!store) throw new Error("Invoice workspace provider required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
