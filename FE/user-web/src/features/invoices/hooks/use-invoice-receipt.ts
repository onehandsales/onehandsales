import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { PreviewScope } from '@/features/preview';
import type { InvoiceDocument } from '../model/invoice-types';
import { validateReceipt, type InvoiceReceiptInput } from '../model/invoice-receipt';
import { useInvoiceStore } from '../data/invoice-context';
import { useInvoiceMutation } from './use-invoice-mutation';
// 기능 : 입금의 최신 초안·첫 확인 snapshot·실제 방문과 확정 결과를 독립적으로 관리한다.
export function useInvoiceReceipt(row: InvoiceDocument, scope: PreviewScope, onSaved: (row: InvoiceDocument) => void, onClose: () => void, available: () => boolean) {
  const { store } = useInvoiceStore(); const mutation = useInvoiceMutation(); const epoch = useRef(0); const phase = epoch.current;
  const [confirm, setConfirm] = useState(false); const [error, setError] = useState(''); const [invalid, setInvalid] = useState(''); const [full, setFull] = useState(true); const fullRef = useRef(true);
  const [draft, setDraft] = useState<InvoiceReceiptInput>(() => ({ amount: ((row.totalMinor - row.paidMinor) / 100).toFixed(2), method: 'bank', day: new Date(store.now()).toISOString().slice(0, 10), note: '', notify: false, message: '' })); const latest = useRef(draft);
  const attempt = useRef<{ id: string; revision: number; input: InvoiceReceiptInput } | null>(null);
  const form = useRef<HTMLFormElement>(null); const focus = useRef<{ origin: Element | null; selector: string } | null>(null);
  const composing = useRef(false); const ended = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 기능 : 이전 확인 단계·닫힌 모달·실제 이력의 콜백을 즉시 거부한다.
  function current() { return mutation.current() && phase === epoch.current; }
  // 기능 : 현재 조회와 권한을 확인하고 렌더 전 요청 잠금도 검사한다.
  function writable() { return current() && available() && !mutation.locked(); }
  // 기능 : 폼이 소유한 초점만 입력/확인/오류 대상으로 예약한다.
  function requestFocus(selector: string) { const origin = document.activeElement; focus.current = origin === document.body || form.current?.closest('dialog')?.contains(origin) ? { origin, selector } : null; }
  // 기능 : 연속 입력을 최신 초안에 합치며 실제 수정만 실패 의도를 폐기한다.
  function change<K extends keyof InvoiceReceiptInput>(key: K, value: InvoiceReceiptInput[K]) { if (!writable() || confirm || (key === 'amount' && fullRef.current) || latest.current[key] === value) return; mutation.cancel(); setError(''); setInvalid(''); attempt.current = null; latest.current = { ...latest.current, [key]: value }; setDraft(latest.current); }
  // 기능 : Full/Partial 변경은 동기 잠금 아래 현재 잔액 제안과 초안 모드를 함께 갱신한다.
  function mode(value: boolean) { if (!writable() || confirm || fullRef.current === value) return; fullRef.current = value; setFull(value); attempt.current = null; mutation.cancel(); setError(''); setInvalid(''); if (value) { latest.current = { ...latest.current, amount: ((row.totalMinor - row.paidMinor) / 100).toFixed(2) }; setDraft(latest.current); } }
  // 기능 : 첫 검증 입력을 확인에 고정하고 같은 실패 의도만 동일 receipt 요청으로 재시도한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!writable() || composing.current || ended.current) return; setError(''); setInvalid('');
    if (!confirm) {
      try { validateReceipt(row, latest.current, store.now()); }
      catch (reason) { const field = reason instanceof Error && 'field' in reason && typeof reason.field === 'string' ? reason.field : ''; setError(reason instanceof Error ? reason.message : 'Unable to validate payment.'); setInvalid(field); requestFocus(field ? `[name="${field}"]` : '[data-receipt-error]'); return; }
      attempt.current ??= { id: crypto.randomUUID(), revision: row.revision, input: { ...latest.current } }; latest.current = attempt.current.input; setDraft(latest.current); requestFocus('[data-receipt-confirm]'); epoch.current++; setConfirm(true); return;
    }
    const captured = attempt.current; if (!captured) return; requestFocus('[data-receipt-error]');
    const result = await mutation.run(signal => store.recordPayment(scope, row.id, captured.revision, captured.input, captured.id, signal));
    if (result && current()) { onSaved(result); close(); }
  }
  // 기능 : 현재 모달만 닫아 요청/초안을 폐기하며 확정 receipt는 되돌리지 않는다.
  function close() { if (!current() || !mutation.close()) return; epoch.current++; composing.current = false; ended.current = false; if (timer.current) clearTimeout(timer.current); focus.current = null; onClose(); }
  // 기능 : 확인 Back은 오류를 지우고 입력/첫 실패 의도를 유지한다.
  function back() { if (!writable() || !confirm) return; mutation.cancel(); setError(''); setInvalid(''); requestFocus('[aria-label="Payment amount"]'); epoch.current++; setConfirm(false); }
  // 기능 : 현재 필드의 첫 오류를 설명과 연결한다.
  function field(name: string) { return { name, 'aria-invalid': invalid === name, 'aria-describedby': invalid === name ? 'invoice-receipt-error' : undefined }; }
  // 기능 : 새 조합을 이전 종료 예약과 분리한다.
  function compositionStart() { if (!current()) return; if (timer.current) clearTimeout(timer.current); composing.current = true; ended.current = false; }
  // 기능 : 조합 종료와 229 직후 제출을 한 이벤트 차례 보류한다.
  function compositionEnd() { if (!current()) return; composing.current = false; ended.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { ended.current = false; timer.current = null; }, 0); }
  // 기능 : 일반 Enter는 유지하며 네이티브 조합/229 Enter만 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === 'Enter' && (composing.current || ended.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); compositionEnd(); } }
  // 기능 : 단계/오류 렌더 뒤 소유 초점만 복구하고 외부 초점은 보존한다.
  useEffect(function restoreFocus() { const pending = focus.current; if (!pending || !current()) return; if (document.activeElement !== pending.origin && document.activeElement !== document.body) { focus.current = null; return; } const node = form.current?.querySelector<HTMLElement>(pending.selector) ?? (error || mutation.error ? form.current?.querySelector<HTMLElement>('[data-receipt-error]') : null); if (node) { node.focus(); focus.current = null; } });
  // 기능 : 해제/StrictMode 정리에 조합 타이머와 예약 초점을 해제한다.
  useEffect(function cleanup() { return () => { if (timer.current) clearTimeout(timer.current); focus.current = null; }; }, []);
  return { draft, change, full, mode, confirm, back, submit, close, pending: mutation.pending, error: error || mutation.error, form, field, current, entry: mutation.entry, formEvents: { onCompositionStart: compositionStart, onCompositionEnd: compositionEnd, onKeyDown: keyDown } };
}
