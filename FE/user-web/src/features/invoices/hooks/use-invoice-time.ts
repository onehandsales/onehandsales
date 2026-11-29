import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceItem } from "../model/invoice-types";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceMutation } from "./use-invoice-mutation";
import { invoiceTimeRange } from "../model/invoice-time";
// 기능 : 시간 선택 초안·기간·준비 요청을 관리하고 기존 시간 snapshot을 재조회로 덮어쓰지 않는다.
export function useInvoiceTime(scope: PreviewScope, documentId: string, previous: InvoiceItem[], onPrepared: (items: InvoiceItem[]) => void) {
  const { store } = useInvoiceStore(); const mutation = useInvoiceMutation(); const intent = useRef(crypto.randomUUID()); const composing = useRef(false);
  const query = useInvoiceTimeOptions(scope, documentId);
  const old = previous.flatMap(item => item.time ?? []); const all = [...old, ...(query.data ?? []).filter(entry => !old.some(value => value.id === entry.id))];
  const days = all.map(entry => entry.day).sort(); const [range, setRange] = useState<{ from: string; to: string } | null>(null); const current = range ?? { from: days[0] ?? "", to: days.at(-1) ?? "" };
  const [selection, setSelection] = useState<string[] | null>(old.length ? old.map(entry => entry.id) : null);
  let rangeError = ""; try { invoiceTimeRange(current.from, current.to); } catch (error) { rangeError = error instanceof Error ? error.message : "Invalid period."; }
  const available = rangeError ? [] : all.filter(entry => entry.day >= current.from && entry.day <= current.to); const ids = selection ?? available.map(entry => entry.id); const selected = available.filter(entry => ids.includes(entry.id));
  // 기능 : 기간 변경은 이전 선택과 실패 의도를 폐기하고 현재 기간의 기록만 다시 선택한다.
  function changeRange(key: "from" | "to", value: string) { if (mutation.pending) return; setRange({ ...current, [key]: value }); setSelection(null); intent.current = crypto.randomUUID(); }
  // 기능 : 독립 기록 ID 선택을 토글하고 변경된 제출에 새 의도를 부여한다.
  function toggle(id: string) { if (mutation.pending) return; setSelection(ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id]); intent.current = crypto.randomUUID(); }
  // 기능 : 하위 확정은 준비된 시간 항목만 상위 초안에 전달하며 문서·Billed는 저장하지 않는다.
  async function prepare() { if (composing.current || rangeError || query.isError || query.isPending || query.isFetching) return; const result = await mutation.run(signal => store.prepareTime(scope, documentId, { ...current, ids: selected.map(entry => entry.id), previous }, intent.current, signal)); if (result) onPrepared(result); }
  return { query, all, available, selected, range: current, rangeError, changeRange, toggle, prepare, composing, ...mutation };
}

// 기능 : 편집 안내와 시간 모달이 같은 범위·문서 키의 미청구 조회를 공유한다.
export function useInvoiceTimeOptions(scope: PreviewScope, documentId: string) { const { store, state } = useInvoiceStore(); return useQuery({ queryKey: ["invoice-time", scope.actorId, scope.workspaceId, scope.revision, state.scenario, documentId], queryFn: ({ signal }) => store.timeOptions(scope, documentId, signal), retry: false, gcTime: 0 }); }
