import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useInvoicePaymentStore } from "../data/payment-context";
import { useInvoiceEntry } from "./use-invoice-entry";

// 기능 : 결제의 외부 문맥 세대와 청구서 방문을 결합하되 정상 연결 publish는 유지한다.
export function usePaymentEntry() {
  const entry = useInvoiceEntry(); const { store } = useInvoicePaymentStore();
  const getContext = useCallback(() => store.getSnapshot().contextRevision, [store]);
  const context = useSyncExternalStore(store.subscribe, getContext);
  const lifetime = useMemo(() => ({ context, entry, controller: new AbortController() }), [context, entry]);
  useEffect(function subscribeContext() {
    lifetime.controller = new AbortController();
    // 기능 : 실제 방문 또는 결제 시나리오 변경을 진행 요청에 즉시 전달한다.
    function invalidate() { if (!entry.isCurrent() || getContext() !== context) lifetime.controller.abort(); }
    const stop = store.subscribe(invalidate); const signal = entry.lifetime.controller.signal; signal.addEventListener('abort', invalidate); invalidate();
    return function cleanup() { stop(); signal.removeEventListener('abort', invalidate); lifetime.controller.abort(); };
  }, [context, entry, getContext, lifetime, store]);
  const isCurrent = useCallback(() => entry.isCurrent() && getContext() === context && !lifetime.controller.signal.aborted, [entry, getContext, context, lifetime]);
  return useMemo(() => ({ source: entry.source, context, isCurrent, lifetime, key: `${entry.key}:${context}` }), [isCurrent, lifetime, entry.key, entry.source, context]);
}
