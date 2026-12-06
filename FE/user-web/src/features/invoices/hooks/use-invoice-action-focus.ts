import { useEffect, useRef } from 'react';
import { useInvoiceEntry } from './use-invoice-entry';

// 기능 : 발송/입금 모달의 소유 초점을 현재 문서 재조회 뒤 실제 진입점으로 돌린다.
export function useInvoiceActionFocus() {
  const entry = useInvoiceEntry();
  const pending = useRef<{ key: string; target: HTMLButtonElement; anchor: Element | null } | null>(null);
  // 기능 : 모달 내부나 소멸한 제어의 초점만 복귀 예약하고 외부 초점은 보존한다.
  function request(target: HTMLButtonElement | null, container: Element | null) {
    const active = document.activeElement;
    pending.current = entry.isCurrent() && target && (active === document.body || container?.contains(active)) ? { key: entry.key, target, anchor: active } : null;
  }
  // 기능 : 새 모달/다른 진입은 이전 복귀 예약을 폐기한다.
  function discard() { pending.current = null; }
  // 기능 : 상위 fieldset까지 조회 잠금이 풀리면 복귀하며 새 방문/외부 초점은 보존한다.
  useEffect(function restore() {
    const value = pending.current; if (!value) return;
    if (!entry.isCurrent() || value.key !== entry.key || !value.target.isConnected || (document.activeElement !== document.body && document.activeElement !== value.anchor)) { pending.current = null; return; }
    if (!value.target.matches(':disabled')) { pending.current = null; value.target.focus(); return; }
    const heading = value.target.closest('.invoice-document')?.querySelector<HTMLElement>('h1[tabindex]');
    if (heading) { heading.focus(); value.anchor = heading; }
  });
  // 기능 : 해제된 문서의 예약 참조를 폐기한다.
  useEffect(function lifetime() { return () => { pending.current = null; }; }, []);
  return { request, discard };
}
