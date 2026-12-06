import { useContext, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClientContext } from '@/features/clients';
import { ProjectContext } from '@/features/projects';
import type { PreviewScope } from '@/features/preview';
import type { InvoiceDocument } from '../model/invoice-types';
import { invoiceScheduleTime, validateDelivery, type InvoiceDeliveryInput } from '../model/invoice-delivery';
import { useInvoiceStore } from '../data/invoice-context';
import { useInvoiceMutation } from './use-invoice-mutation';
type Stage = 'intro' | 'compose' | 'confirm' | 'cancel' | null;
// 기능 : 실제 방문·모달/단계 세대와 첫 발송/취소 의도를 분리하여 최신 입력만 확인·저장한다.
export function useInvoiceDelivery(row: InvoiceDocument, scope: PreviewScope, dirty: boolean, onSaved: (row: InvoiceDocument) => void, available: () => boolean, isDirty: () => boolean) {
  const { store, state } = useInvoiceStore(); const mutation = useInvoiceMutation(); const cache = useQueryClient();
  const clients = useContext(ClientContext); const projects = useContext(ProjectContext); if (!clients || !projects) throw new Error('Invoice relations required');
  const clientState = useSyncExternalStore(clients.subscribe, clients.getSnapshot); const projectState = useSyncExternalStore(projects.subscribe, projects.getSnapshot);
  const [view, setView] = useState({ stage: null as Stage, epoch: 0, opening: 0 }); const live = useRef(view); const stage = view.stage;
  const [error, setError] = useState(''); const [invalid, setInvalid] = useState(''); const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState<InvoiceDeliveryInput>({ mode: 'send', contactIds: [], subject: '', message: '', attachmentIds: [] }); const latest = useRef(draft);
  const touched = useRef(false); const attempt = useRef<{ id: string; revision: number; input: InvoiceDeliveryInput; deliveryId?: string } | null>(null);
  const form = useRef<HTMLFormElement>(null); const focus = useRef<{ origin: Element | null; selector: string } | null>(null);
  const composing = useRef(false); const ended = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const key = ['invoice-delivery-contacts', scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, row.id, mutation.entry.key, view.opening, clientState.version, projectState.version];
  const choices = useQuery({ queryKey: key, queryFn: ({ signal }) => store.choices(scope, signal), enabled: stage === 'compose' || stage === 'confirm', retry: false, gcTime: 0 });
  const client = choices.data?.clients.clients.find(value => value.id === row.clientId);
  const contacts = choices.data?.clients.contacts.filter(value => client?.contactIds.includes(value.id)) ?? [];
  const active = row.deliveries.find(value => value.mode === 'schedule' && value.cancelledAt === null);
  const selected = touched.current ? draft.contactIds : client?.defaultContactId ? [client.defaultContactId] : [];
  // 기능 : 닫기/단계 전환/실제 이력 이후의 이전 제어를 동기적으로 거부한다.
  function current() { return mutation.current() && live.current.epoch === view.epoch; }
  // 기능 : 저장 중·현재 조회 불가·권한 변경 뒤에는 입력과 실행을 허용하지 않는다.
  function writable() { return current() && available() && !mutation.locked(); }
  // 기능 : 실제 조회 상태와 렌더 결과가 일치할 때만 연락처를 사용하거나 Retry한다.
  function choicesCurrent() { const value = cache.getQueryState(key); return current() && clients!.getSnapshot() === clientState && projects!.getSnapshot() === projectState && value?.fetchStatus === 'idle' && value.data === choices.data && value.error === choices.error && value.dataUpdatedAt === choices.dataUpdatedAt && value.errorUpdatedAt === choices.errorUpdatedAt; }
  // 기능 : 단계 전환을 즉시 소비해 같은 렌더의 두 번째 조작을 차단한다.
  function move(next: Stage, opening = view.opening) { live.current = { stage: next, epoch: live.current.epoch + 1, opening }; setView(live.current); }
  // 기능 : 현재 소유 초점만 다음 단계/오류 대상으로 이동하도록 예약한다.
  function requestFocus(selector: string) { const active = document.activeElement; focus.current = active === document.body || form.current?.closest('dialog')?.contains(active) ? { origin: active, selector } : null; }
  // 기능 : 조합 예약은 새 열기와 닫기에서 폐기한다.
  function clearComposition() { composing.current = false; ended.current = false; if (timer.current) clearTimeout(timer.current); timer.current = null; }
  // 기능 : 저장된 문서의 현재 발송 또는 예약 취소 대상을 새 모달 의도로 고정한다.
  function open(mode: 'send' | 'schedule') {
    if (!writable() || stage !== null || row.paidMinor > 0) return false;
    mutation.cancel(); setNotice(''); setError(''); setInvalid(''); clearComposition(); attempt.current = null; touched.current = false;
    if (isDirty()) { move(null); setError('Save or cancel your invoice changes before sending or scheduling.'); return true; }
    try { if (mode === 'schedule' && !active) invoiceScheduleTime(row.issued, store.now()); } catch (reason) { move(null); setError((reason as Error).message); return true; }
    latest.current = { mode, contactIds: [], subject: `Invoice #${row.number} from ${row.companyName || row.senderName}`, message: '', attachmentIds: [] }; setDraft(latest.current);
    if (active) attempt.current = { id: crypto.randomUUID(), revision: row.revision, input: latest.current, deliveryId: active.id };
    move(active ? 'cancel' : mode === 'schedule' ? 'intro' : 'compose', view.opening + 1); return true;
  }
  // 기능 : 닫기는 해당 초안/요청만 폐기하고 확정 예약이나 발송 기록은 유지한다.
  function close() { if (!current() || !stage) return false; mutation.cancel(); move(null); attempt.current = null; focus.current = null; clearComposition(); setError(''); setInvalid(''); return true; }
  // 기능 : Back은 첫 실패 의도를 보존하고 입력 단계의 실제 수신자에 초점을 돌린다.
  function back() { if (!writable() || stage !== 'confirm') return false; mutation.cancel(); setError(''); setInvalid(''); requestFocus('[aria-label="Invoice recipient"]'); move('compose'); return true; }
  // 기능 : 최신 전체 초안에 연속 입력을 누적하며 명시 수정만 실패 의도를 끝낸다.
  function change<K extends keyof InvoiceDeliveryInput>(name: K, value: InvoiceDeliveryInput[K]) {
    if (!writable() || stage !== 'compose' || !choicesCurrent() || !choices.isSuccess) return;
    const previous = name === 'contactIds' && !touched.current ? selected : latest.current[name]; if (JSON.stringify(previous) === JSON.stringify(value)) return;
    if (name === 'contactIds') touched.current = true;
    latest.current = { ...latest.current, [name]: value }; setDraft(latest.current); attempt.current = null; mutation.cancel(); setError(''); setInvalid(''); setNotice('');
  }
  // 기능 : 연속 첨부 선택을 최신 ID 배열에 누적한다.
  function toggleAttachment(id: string, checked: boolean) { const ids = latest.current.attachmentIds; change('attachmentIds', checked ? [...new Set([...ids, id])] : ids.filter(value => value !== id)); }
  // 기능 : 현재 실패한 연락처 조회만 재시도하고 사라질 버튼의 초점을 상태 영역에 보관한다.
  function retryChoices() { if (!writable() || !choices.isError || !choicesCurrent()) return; requestFocus('[data-delivery-query]'); void choices.refetch(); }
  // 기능 : 조합 종료 직후와 229의 기본 제출을 한 이벤트 주기 동안 막는다.
  function compositionEnd() { if (!current()) return; composing.current = false; ended.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { ended.current = false; timer.current = null; }, 0); }
  // 기능 : 연속 조합은 이전 종료 예약과 분리한다.
  function compositionStart() { if (!current()) return; clearComposition(); composing.current = true; }
  // 기능 : 일반 버튼/textarea Enter는 유지하고 IME Enter만 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === 'Enter' && (composing.current || ended.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); compositionEnd(); } }
  // 기능 : 입력 검증 뒤 첫 snapshot을 고정하고 최종 확인에서만 같은 의도로 목 저장한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!writable() || !stage || isDirty() || composing.current || ended.current) return;
    if (stage === 'intro') { requestFocus('[data-delivery-query], [aria-label="Invoice recipient"]'); move('compose'); return; }
    if (stage === 'compose') {
      if (!choicesCurrent() || !choices.isSuccess) return;
      const input = { ...latest.current, contactIds: touched.current ? [...latest.current.contactIds] : [...selected], attachmentIds: [...latest.current.attachmentIds] };
      let field = ''; if (!input.contactIds.length || input.contactIds.some(id => !contacts.some(contact => contact.id === id))) field = 'contactIds'; else if (!input.subject.trim() || input.subject.length > 200) field = 'subject'; else if (input.message.length > 5000) field = 'message';
      try { if (field === 'contactIds') throw new Error('Choose an available recipient.'); validateDelivery(row, input, store.now()); }
      catch (reason) { setInvalid(field); setError((reason as Error).message); requestFocus(field ? `[name="${field}"]` : '[data-delivery-error]'); return; }
      attempt.current ??= { id: crypto.randomUUID(), revision: row.revision, input }; latest.current = attempt.current.input; setDraft(latest.current); touched.current = true; setError(''); setInvalid(''); requestFocus('[data-delivery-confirm]'); move('confirm'); return;
    }
    const captured = attempt.current; if (!captured || (!captured.deliveryId && (!choicesCurrent() || !choices.isSuccess))) return; requestFocus('[data-delivery-error]');
    const result = await mutation.run(signal => captured.deliveryId ? store.cancelSchedule(scope, row.id, captured.deliveryId, captured.id, signal) : store.deliver(scope, row.id, captured.revision, captured.input, captured.id, signal));
    if (result && current()) { onSaved(result); move(null); attempt.current = null; focus.current = null; setNotice(captured.deliveryId ? 'Auto-sending disabled locally.' : captured.input.mode === 'schedule' ? 'Invoice scheduled locally. No email will be sent automatically.' : 'Invoice marked Sent locally. No email was sent.'); }
  }
  // 기능 : 현재 오류 안내만 닫고 이전 안내 콜백은 무시한다.
  function dismissError() { if (!current() || stage || !error) return false; setError(''); move(null); return true; }
  // 기능 : 새 문서 편집은 이전 발송 안내를 지운다.
  useEffect(function discardFeedback() { if (dirty) { setNotice(''); setError(''); } }, [dirty]);
  // 기능 : 단계/오류/조회 복구는 소유 초점만 이동하고 외부 초점은 보존한다.
  useEffect(function restoreFocus() { const pending = focus.current; if (!pending || !current()) return; if (document.activeElement !== pending.origin && document.activeElement !== document.body) { focus.current = null; return; } const node = form.current?.querySelector<HTMLElement>(pending.selector); if (node) { node.focus(); focus.current = choices.isFetching && node.hasAttribute('data-delivery-query') ? { origin: node, selector: '[aria-label="Invoice recipient"], [data-delivery-query]' } : null; } });
  // 기능 : 해제 시 IME 타이머와 예약 초점을 정리한다.
  useEffect(function cleanup() { return () => { if (timer.current) clearTimeout(timer.current); focus.current = null; }; }, []);
  return { stage, back, error: error || mutation.error, invalid, notice, draft, selected, contacts, choices, active, open, close, change, toggleAttachment, submit, pending: mutation.pending, dismissError, retryChoices, current, writable, form, entry: mutation.entry, formEvents: { onCompositionStart: compositionStart, onCompositionEnd: compositionEnd, onKeyDown: keyDown } };
}
