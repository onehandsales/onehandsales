import { copyContent } from '../model/invoice-content';
import { invoiceDetailErrors } from '../model/invoice-detail-errors';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { PreviewScope } from '@/features/preview';
import type { InvoiceDocument, InvoiceDetails, InvoiceContent } from '../model/invoice-types';
import { useInvoiceStore } from '../data/invoice-context';
import { useInvoiceMutation } from './use-invoice-mutation';
// 기능 : 파일 바이트는 보존하고 문서 편집 값만 독립 복사한다.
function details(row: InvoiceDocument): InvoiceDetails { return { issued: row.issued, due: row.due, note: row.note, taxId: row.taxId, content: copyContent(row.content) }; }
// 기능 : 열기·취소 세대별 최신 문서 초안과 첫 저장 snapshot·조회·초점 수명을 관리한다.
export function useInvoiceDetails(initial: InvoiceDocument, scope: PreviewScope, available: () => boolean) {
  const { store } = useInvoiceStore(); const mutation = useInvoiceMutation(); const [saved, setSaved] = useState(initial); const savedRef = useRef(saved);
  const [draft, setDraft] = useState(() => details(initial)); const latest = useRef(draft); const epoch = useRef(0); const phase = epoch.current;
  const [dirty, setDirty] = useState(false); const dirtyRef = useRef(false); const [resetKey, setResetKey] = useState(0); const [notice, setNotice] = useState('');
  const attempt = useRef<{ input: InvoiceDetails; revision: number; id: string } | null>(null);
  const composing = useRef(false); const endGuard = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const form = useRef<HTMLFormElement>(null); const focusOrigin = useRef<Element | null>(null); const [errors, setErrors] = useState<Record<string, string>>({});
  // 기능 : 취소/저장 전 세대와 실제 방문이 바뀐 콜백을 거부한다.
  function current() { return mutation.current() && phase === epoch.current; }
  // 기능 : 현재 조회의 미지급 Drafted 문서만 동기 잠금 전에 편집할 수 있다.
  function writable() { return current() && available() && !mutation.locked() && initial.status === 'Drafted' && initial.paidMinor === 0 && initial.revision >= savedRef.current.revision; }
  // 기능 : 최신 문서 전체에 입력을 누적하고 실패 의도는 명시 수정에서만 끝낸다.
  function change<K extends keyof InvoiceDetails>(key: K, value: InvoiceDetails[K]) { if (!writable() || latest.current[key] === value) return false; latest.current = { ...latest.current, [key]: value }; dirtyRef.current = true; setDirty(true); setNotice(''); attempt.current = null; mutation.cancel(); setErrors({}); setDraft(latest.current); return true; }
  // 기능 : 항목/파일의 연속 변경을 같은 최신 content에 합쳐 무관한 초안을 보존한다.
  function changeContent(update: InvoiceContent | ((value: InvoiceContent) => InvoiceContent)) { if (!writable()) return false; const next = typeof update === 'function' ? update(latest.current.content!) : update; return change('content', next); }
  // 기능 : Cancel은 현재 요청을 폐기하고 최신 저장본으로 새 편집 세대를 시작한다.
  function cancelDraft() { if (!current()) return; mutation.cancel(); epoch.current++; const row = initial.revision > savedRef.current.revision ? initial : savedRef.current; savedRef.current = row; setSaved(row); latest.current = details(row); setDraft(latest.current); dirtyRef.current = false; setDirty(false); setResetKey(value => value + 1); setNotice(''); setErrors({}); attempt.current = null; composing.current = false; endGuard.current = false; if (timer.current) clearTimeout(timer.current); }
  // 기능 : 첫 유효 전체 문서와 revision을 고정해 중복/실패 재시도를 원자 저장한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!writable() || composing.current || endGuard.current) return; setNotice('');
    const problems = invoiceDetailErrors(latest.current, initial.id, scope.workspaceId); setErrors(problems); focusOrigin.current = document.activeElement;
    if (Object.keys(problems).length) return;
    attempt.current ??= { input: { ...latest.current, content: copyContent(latest.current.content!) }, revision: savedRef.current.revision, id: crypto.randomUUID() }; const captured = attempt.current;
    const result = await mutation.run(signal => store.updateDocument(scope, initial.id, captured.revision, captured.input, captured.id, signal));
    if (result && current()) { savedRef.current = result; setSaved(result); latest.current = details(result); setDraft(latest.current); dirtyRef.current = false; setDirty(false); attempt.current = null; epoch.current++; setResetKey(value => value + 1); setNotice('Invoice changes saved locally.'); }
  }
  // 기능 : 직접 연결 발송/입금의 확정 결과만 현재 문서에 반영한다.
  function acceptSaved(row: InvoiceDocument) { if (!current() || row.id !== initial.id) return; savedRef.current = row; setSaved(row); latest.current = details(row); setDraft(latest.current); dirtyRef.current = false; setDirty(false); attempt.current = null; epoch.current++; setResetKey(value => value + 1); setNotice(''); }
  // 기능 : 검증/저장 오류는 렌더 후 첫 입력에 연결하며 외부로 옮긴 초점은 유지한다.
  useEffect(function focusError() { if (!current() || !focusOrigin.current || (document.activeElement !== focusOrigin.current && document.activeElement !== document.body)) return; const first = Object.keys(errors)[0]; if (first || mutation.error) { (form.current?.querySelector<HTMLElement>(`[name="${first}"]`) ?? form.current?.querySelector<HTMLElement>('[data-document-error]'))?.focus(); focusOrigin.current = null; } });
  // 기능 : 현재 필드의 오류와 공통 설명을 연결한다.
  function field(name: string) { return { name, 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? 'invoice-document-error' : undefined }; }
  // 기능 : 새 조합은 이전 종료 예약을 해제한다.
  function compositionStart() { if (!current()) return; if (timer.current) clearTimeout(timer.current); composing.current = true; endGuard.current = false; }
  // 기능 : 조합 종료 직후 상위 문서 제출을 보류한다.
  function compositionEnd() { if (!current()) return; composing.current = false; endGuard.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { endGuard.current = false; timer.current = null; }, 0); }
  // 기능 : Enter의 네이티브 조합·229 기본 제출도 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === 'Enter' && (composing.current || endGuard.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); compositionEnd(); } }
  // 기능 : 해제 시 조합 예약을 정리한다.
  useEffect(function cleanup() { return () => { if (timer.current) clearTimeout(timer.current); }; }, []);
  // 기능 : 렌더 전 입력도 현재 미저장 여부로 확인한다.
  function isDirty() { return dirtyRef.current; }
  return { ...mutation, current, writable, acceptSaved, draft, saved, resetKey, dirty, isDirty, change, changeContent, submit, notice, composing, cancelDraft, form, field, errors, error: Object.values(errors)[0] ?? mutation.error, formEvents: { onCompositionStart: compositionStart, onCompositionEnd: compositionEnd, onKeyDown: keyDown } };
}
