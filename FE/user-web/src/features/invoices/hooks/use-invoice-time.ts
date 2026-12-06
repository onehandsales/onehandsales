import { useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ProjectContext } from "@/features/projects";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceItem, InvoiceTimeSelection } from "../model/invoice-types";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceMutation } from "./use-invoice-mutation";
import { useInvoiceEntry } from "./use-invoice-entry";
import { invoiceTimeRange } from "../model/invoice-time";
// 기능 : 시간 선택의 최신 초안·첫 제출·현재 방문을 분리하며 원본 시간은 변경하지 않는다.
export function useInvoiceTime(scope: PreviewScope, documentId: string, previous: InvoiceItem[], onPrepared: (items: InvoiceItem[]) => void, accessible: () => boolean) {
  const { store } = useInvoiceStore(); const mutation = useInvoiceMutation(); const composing = useRef(false); const ended = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const query = useInvoiceTimeOptions(scope, documentId);
  const old = previous.flatMap(item => item.time ?? []); const all = [...old, ...(query.data ?? []).filter(entry => !old.some(value => value.id === entry.id))];
  const days = all.map(entry => entry.day).sort(); const [range, setRange] = useState<{ from: string; to: string } | null>(null); const current = range ?? { from: days[0] ?? "", to: days.at(-1) ?? "" };
  const [selection, setSelection] = useState<string[] | null>(old.length ? old.map(entry => entry.id) : null);
  const latest = useRef({ range: current, selection }); latest.current = { range: current, selection };
  const attempt = useRef<{ id: string; input: InvoiceTimeSelection } | null>(null);
  let rangeError = ""; try { invoiceTimeRange(current.from, current.to); } catch (error) { rangeError = error instanceof Error ? error.message : "Invalid period."; }
  const available = rangeError ? [] : all.filter(entry => entry.day >= current.from && entry.day <= current.to); const ids = selection ?? available.map(entry => entry.id); const selected = available.filter(entry => ids.includes(entry.id));
  // 기능 : 실제 조회/부모 초안/방문이 유효한 동안만 시간 입력과 준비를 허용한다.
  function writable() { return mutation.current() && accessible() && !mutation.locked() && query.isCurrent() && query.isSuccess; }
  // 기능 : 연속 기간 입력은 최신 양끝을 합치고 새 선택 의도로 전환한다.
  function changeRange(key: "from" | "to", value: string) { if (!writable()) return; const next = { ...latest.current.range, [key]: value }; latest.current = { range: next, selection: null }; setRange(next); setSelection(null); attempt.current = null; }
  // 기능 : 같은 렌더의 여러 체크도 마지막 ID 선택에 누적한다.
  function toggle(id: string) { if (!writable() || !available.some(entry => entry.id === id)) return; const chosen = latest.current.selection ?? available.map(entry => entry.id); const next = chosen.includes(id) ? chosen.filter(value => value !== id) : [...chosen, id]; latest.current.selection = next; setSelection(next); attempt.current = null; }
  // 기능 : 조합 종료와 229 직후의 제출을 한 이벤트 주기 동안 차단한다.
  function guardComposition() { ended.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { ended.current = false; timer.current = null; }, 0); }
  // 기능 : 하위 선택이 해제되면 조합 종료 예약을 정리한다.
  useEffect(function clearCompositionTimer() { return () => { if (timer.current) clearTimeout(timer.current); }; }, []);
  // 기능 : 최초 유효 선택을 고정하고 하위 확정만 상위 초안으로 전달한다.
  async function prepare() {
    if (!writable() || composing.current || ended.current) return;
    if (!attempt.current) {
      const value = latest.current; try { invoiceTimeRange(value.range.from, value.range.to); } catch { return; }
      const candidates = all.filter(entry => entry.day >= value.range.from && entry.day <= value.range.to); const chosen = candidates.filter(entry => value.selection === null || value.selection.includes(entry.id)); if (!chosen.length) return;
      attempt.current = { id: crypto.randomUUID(), input: { ...value.range, ids: chosen.map(entry => entry.id), previous } };
    }
    const submitted = attempt.current;
    const result = await mutation.run(signal => store.prepareTime(scope, documentId, submitted.input, submitted.id, signal)); if (result && mutation.current() && accessible()) onPrepared(result);
  }
  return { query, all, available, selected, hasAttempt: attempt.current !== null, range: current, rangeError, changeRange, toggle, prepare, composing, guardComposition, writable, ...mutation };
}
// 기능 : 프로젝트 원본/실제 방문별 조회를 공유하고 이전 조회·Retry를 차단한다.
export function useInvoiceTimeOptions(scope: PreviewScope, documentId: string) {
  const { store, state } = useInvoiceStore(); const entry = useInvoiceEntry(); const cache = useQueryClient(); const projects = useContext(ProjectContext); if (!projects) throw new Error('Project provider required'); const projectState = useSyncExternalStore(projects.subscribe, projects.getSnapshot);
  const key = ["invoice-time", scope.actorId, scope.workspaceId, scope.revision, state.contextRevision, projectState.version, documentId, entry.key];
  // 이유 : 안내와 모달이 공유하는 조회는 Query의 구독 수명에 연결하고 한 모달의 StrictMode 정리로 다른 소비자를 취소하지 않는다.
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => store.timeOptions(scope, documentId, signal), retry: false, gcTime: 0 });
  // 기능 : 렌더 정리 전 실제 범위·조회 상태와 비교한다.
  function isCurrent() { const current = cache.getQueryState(key); return entry.isCurrent() && projects!.getSnapshot() === projectState && current?.fetchStatus === 'idle' && current.data === query.data && current.error === query.error && current.dataUpdatedAt === query.dataUpdatedAt && current.errorUpdatedAt === query.errorUpdatedAt; }
  // 기능 : 현재 실패한 조회만 재실행한다.
  function retry() { if (query.isError && isCurrent()) return query.refetch(); }
  return { ...query, isCurrent, retry, entry };
}
