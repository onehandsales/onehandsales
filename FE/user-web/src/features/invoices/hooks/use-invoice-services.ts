import { useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ServiceContext } from '@/features/services';
import type { PreviewScope } from '@/features/preview';
import { useInvoiceStore } from '../data/invoice-context';
import { useInvoiceEntry } from './use-invoice-entry';
// 기능 : 서비스 원본 버전·실제 방문별 추천을 읽고 오래된 선택/Retry를 차단한다.
export function useInvoiceServices(scope: PreviewScope) {
  const { store, state } = useInvoiceStore(); const entry = useInvoiceEntry(); const cache = useQueryClient(); const services = useContext(ServiceContext); if (!services) throw new Error('Service provider required');
  const serviceState = useSyncExternalStore(services.subscribe, services.getSnapshot);
  const status = useRef<HTMLParagraphElement>(null); const focus = useRef<{root: Element; node: HTMLElement} | null>(null);
  const key = ['invoice-services', scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, serviceState.version, entry.key];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => store.services(scope, AbortSignal.any([signal, entry.lifetime.controller.signal])), retry: false, gcTime: 0 });
  // 기능 : 조회 중/복구 후 이전 응답과 외부 원본 변경 뒤 선택을 거부한다.
  function isCurrent() { const current = cache.getQueryState(key); return entry.isCurrent() && services!.getSnapshot() === serviceState && current?.fetchStatus === 'idle' && current.data === query.data && current.error === query.error && current.dataUpdatedAt === query.dataUpdatedAt && current.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 실제 실패한 추천 조회만 재시도한다.
  function retry() { if (!query.isError || !isCurrent()) return; const node = status.current, root = node?.closest('.invoice-items'); if (node && root && (node.contains(document.activeElement) || document.activeElement === document.body)) { node.focus(); focus.current = { node, root }; } return query.refetch(); }
  // 기능 : 추천 Retry가 소유한 초점만 현재 결과로 옮기고 외부 초점은 보존한다.
  useEffect(function restoreRetry() { const target = focus.current; if (!target || query.isFetching) return; focus.current = null; if (!entry.isCurrent() || !target.root.isConnected || (document.activeElement !== target.node && document.activeElement !== document.body && document.activeElement !== status.current)) return; (query.isError ? status.current : target.root.querySelector<HTMLElement>('.invoice-service-option, .invoice-item-name input'))?.focus(); }, [entry, query.isFetching, query.isError]);
  return { ...query, isCurrent, retry, entry, status };
}
