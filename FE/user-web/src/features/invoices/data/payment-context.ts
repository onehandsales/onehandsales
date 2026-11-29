import { createContext, useContext, useSyncExternalStore } from "react";
import type { InvoicePaymentStore } from "../model/payment-types";
export const InvoicePaymentContext = createContext<InvoicePaymentStore | null>(null);
// 기능 : 목 결제 연결 저장소를 공급자에서 받고 안정된 변경 버전을 구독한다.
export function useInvoicePaymentStore() { const store = useContext(InvoicePaymentContext); if (!store) throw new Error("Invoice payment provider required"); return { store, state: useSyncExternalStore(store.subscribe, store.getSnapshot) }; }
