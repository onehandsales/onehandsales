import { useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceMutation } from "./use-invoice-mutation";
import type { InvoiceCreateDraft, InvoiceDocument } from "../model/invoice-types";
// 기능 : 생성 선택지·입력 초안·재시도 의도를 관리하고 성공한 실제 문서 ID만 전달한다.
export function useInvoiceCreation(scope: PreviewScope, projectId: string | null, onCreated: (row: InvoiceDocument) => void) {
  const { store, state } = useInvoiceStore(); const mutation = useInvoiceMutation();
  const [draft, setDraft] = useState(() => store.initialDraft(scope)); const [attempt, setAttempt] = useState<InvoiceCreateDraft | null>(null);
  const [selectionChanged, setSelectionChanged] = useState(false);
  const intent = useRef(crypto.randomUUID()); const composing = useRef(false);
  const choices = useQuery({ queryKey: ["invoice-choices", scope.actorId, scope.workspaceId, scope.revision, state.scenario], queryFn: ({ signal }) => store.choices(scope, signal), retry: false, gcTime: 0 });
  const requested = choices.data?.projects.find(row => row.id === projectId);
  const effective = { ...draft, clientId: requested && !selectionChanged && !draft.projectId ? requested.clientId : draft.clientId, projectId: draft.projectId || (!selectionChanged ? requested?.id : null) || choices.data?.projects.find(row => row.clientId === draft.clientId)?.id || "" };
  // 기능 : 실패 입력은 재시도까지 고정하며 수정 의도는 새 제출 ID로 분리한다.
  function change<K extends keyof InvoiceCreateDraft>(key: K, value: InvoiceCreateDraft[K]) {
    if (mutation.pending) return;
    mutation.cancel(); setAttempt(null); intent.current = crypto.randomUUID();
    if (key === "clientId" || key === "projectId") setSelectionChanged(true);
    setDraft({ ...effective, [key]: value, ...(key === "clientId" && effective.clientId !== value ? { projectId: choices.data?.projects.find(row => row.clientId === value)?.id ?? "" } : {}) });
  }
  // 기능 : 한 주기 선택에서 간격과 단위를 원자 갱신하여 두 입력의 오래된 상태가 섞이지 않게 한다.
  function schedule(value: string) { if (mutation.pending) return; const [interval, unit] = value.split(":"); if (!interval || (unit !== "weeks" && unit !== "months")) return; mutation.cancel(); setAttempt(null); intent.current = crypto.randomUUID(); setDraft({ ...effective, interval, unit }); }
  // 기능 : 조합 중 제출을 막고 첫 선택·입력을 저장소의 원자 생성 요청에 전달한다.
  async function submit(event: FormEvent) { event.preventDefault(); if (composing.current || mutation.pending || !choices.data) return; const input = attempt ?? effective; setAttempt(input); const result = await mutation.run(signal => store.create(scope, input, intent.current, signal)); if (result) onCreated(result); }
  return { draft: attempt ?? effective, change, schedule, submit, composing, choices, ...mutation };
}
