import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceMutation } from "./use-invoice-mutation";
import { invoiceCreateErrors } from "../model/invoice-document";
import type { InvoiceCreateDraft, InvoiceDocument } from "../model/invoice-types";
// 기능 : 생성 방문의 최신 입력·첫 의도·현재 선택지·확정 ID와 소유 초점을 관리한다.
export function useInvoiceCreation(scope: PreviewScope, projectId: string | null, onCreated: (row: InvoiceDocument) => void, clientId?: string | null) {
  const { store, state } = useInvoiceStore(); const mutation = useInvoiceMutation(); const cache = useQueryClient();
  const [draft, setDraft] = useState(() => store.initialDraft(scope)); const latest = useRef(draft);
  const attempt = useRef<{ input: InvoiceCreateDraft; id: string } | null>(null); const committed = useRef(false); const selectionChanged = useRef(false);
  const composing = useRef(false); const endGuard = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const form = useRef<HTMLFormElement>(null); const status = useRef<HTMLParagraphElement>(null); const focusOrigin = useRef<Element | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({}); const retrying = useRef(false);
  const key = ["invoice-choices", scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, mutation.entry.key];
  const choices = useQuery({ queryKey: key, queryFn: ({ signal }) => store.choices(scope, AbortSignal.any([signal, mutation.entry.lifetime.controller.signal])), retry: false, gcTime: 0 });
  // 기능 : 현재 실패/성공 조회 객체만 소비하고 이전 Retry와 진행 중 선택을 차단한다.
  function currentChoices() { const current = cache.getQueryState(key); return mutation.current() && current?.fetchStatus === 'idle' && current.data === choices.data && current.error === choices.error && current.dataUpdatedAt === choices.dataUpdatedAt && current.errorUpdatedAt === choices.errorUpdatedAt; }
  // 기능 : 새 방문·진행 요청·확정된 생성은 입력이나 재제출로 바꾸지 않는다.
  function writable() { return currentChoices() && choices.isSuccess && !mutation.locked() && !committed.current; }
  // 기능 : 프로젝트 진입 기본 선택은 최초 관계 편집 전까지만 적용한다.
  function input() {
    const value = latest.current; const client = !selectionChanged.current && choices.data?.clients.clients.some(row => row.id === clientId) ? clientId! : value.clientId; const requested = choices.data?.projects.find(row => row.id === projectId);
    return { ...value, clientId: requested && !selectionChanged.current && !value.projectId ? requested.clientId : client, projectId: value.projectId || (!selectionChanged.current ? requested?.id : null) || choices.data?.projects.find(row => row.clientId === client)?.id || "" };
  }
  // 기능 : 렌더 전 변경도 최신 초안에 누적하며 명시 수정은 실패 의도를 끝낸다.
  function edit(value: InvoiceCreateDraft) { latest.current = value; attempt.current = null; mutation.cancel(); setErrors({}); setDraft(value); }
  // 기능 : 같은 관계 재선택은 보존하고 다른 고객 선택만 종속 프로젝트를 바꾼다.
  function change<K extends keyof InvoiceCreateDraft>(key: K, value: InvoiceCreateDraft[K]) {
    if (!writable()) return; const previous = input(); if (previous[key] === value) return;
    if (key === 'clientId' || key === 'projectId') selectionChanged.current = true;
    edit({ ...previous, [key]: value, ...(key === 'clientId' && previous.clientId !== value ? { projectId: choices.data?.projects.find(row => row.clientId === value)?.id ?? '' } : {}) });
  }
  // 기능 : 반복 간격과 단위는 한 선택의 최신 입력으로 함께 바꾼다.
  function schedule(value: string) { if (!writable()) return; const [interval, unit] = value.split(':'); if (!interval || (unit !== 'weeks' && unit !== 'months')) return; const previous = input(); if (previous.interval === interval && previous.unit === unit) return; edit({ ...previous, interval, unit }); }
  // 기능 : 첫 유효 전체 입력만 고정하고 같은 실패 의도는 같은 ID로 재시도한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!writable() || composing.current || endGuard.current) return;
    const value = input(); const problems = invoiceCreateErrors(value);
    if (!choices.data?.clients.clients.some(row => row.id === value.clientId)) problems.clientId = 'Choose an available client.';
    if (!choices.data?.projects.some(row => row.id === value.projectId && row.clientId === value.clientId)) problems.projectId = 'Choose a project belonging to the selected client.';
    focusOrigin.current = document.activeElement; setErrors(problems); if (Object.keys(problems).length) return;
    attempt.current ??= { input: { ...value }, id: crypto.randomUUID() }; const captured = attempt.current;
    const result = await mutation.run(signal => store.create(scope, captured.input, captured.id, signal));
    if (result && mutation.current()) { committed.current = true; onCreated(result); }
  }
  // 기능 : 조회 Retry가 소유한 상태 초점만 재조회 뒤 첫 입력으로 이어준다.
  function retry() { if (!choices.isError || !currentChoices()) return; const active = document.activeElement; if (active === document.body || status.current?.contains(active)) { status.current?.focus(); focusOrigin.current = document.activeElement; retrying.current = true; } return choices.refetch(); }
  // 기능 : 검증은 첫 필드를 열어 설명과 연결하고 비동기 오류는 외부 초점을 보존한다.
  useEffect(function focusResult() {
    if (!mutation.current() || !focusOrigin.current || (document.activeElement !== focusOrigin.current && document.activeElement !== document.body)) return;
    const first = Object.keys(errors)[0];
    if (first) { const field = form.current?.querySelector<HTMLElement>(`[name="${first}"]`); const details = field?.closest('details'); if (details) details.open = true; (field ?? form.current?.querySelector<HTMLElement>('[data-create-error]'))?.focus(); focusOrigin.current = null; }
    else if (mutation.error) { form.current?.querySelector<HTMLElement>('[data-create-error]')?.focus(); focusOrigin.current = null; }
    else if (retrying.current && !choices.isFetching) { (choices.isError ? status.current : form.current?.querySelector<HTMLElement>('select'))?.focus(); retrying.current = false; focusOrigin.current = null; }
  }, [errors, mutation, choices.isFetching, choices.isError]);
  // 기능 : 필드별 검증 설명을 현재 입력에 연결한다.
  function field(name: string) { return { name, 'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? 'invoice-create-error' : undefined }; }
  // 기능 : 새 조합은 이전 종료 예약을 폐기한다.
  function compositionStart() { if (!mutation.current()) return; if (timer.current) clearTimeout(timer.current); composing.current = true; endGuard.current = false; }
  // 기능 : 조합 종료 직후의 Enter와 제출은 다음 이벤트 차례까지 보류한다.
  function compositionEnd() { if (!mutation.current()) return; composing.current = false; endGuard.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { endGuard.current = false; timer.current = null; }, 0); }
  // 기능 : 네이티브 조합과 229 Enter의 기본 제출도 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === 'Enter' && (composing.current || endGuard.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); compositionEnd(); } }
  // 기능 : 생성 열기가 끝나면 조합 예약을 정리한다.
  useEffect(function cleanup() { return () => { if (timer.current) clearTimeout(timer.current); }; }, []);
  return { draft: input(), change, schedule, submit, choices, retry, form, status, field, ...mutation, error: Object.values(errors)[0] ?? mutation.error, formEvents: { onKeyDown: keyDown, onCompositionStart: compositionStart, onCompositionEnd: compositionEnd } };
}
