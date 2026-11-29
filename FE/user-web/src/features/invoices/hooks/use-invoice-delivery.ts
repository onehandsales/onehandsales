import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceDocument } from "../model/invoice-types";
import { invoiceScheduleTime, type InvoiceDeliveryInput } from "../model/invoice-delivery";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceMutation } from "./use-invoice-mutation";
// 기능 : 저장 문서의 발송 초안·예약 확인·취소를 한 모달 수명에 두고 확인 전에는 저장하지 않는다.
export function useInvoiceDelivery(row: InvoiceDocument, scope: PreviewScope, dirty: boolean, onSaved: (row: InvoiceDocument) => void) {
  const { store, state } = useInvoiceStore(); const mutation = useInvoiceMutation(); const composing = useRef(false); const intent = useRef(crypto.randomUUID());
  const [stage, setStage] = useState<"intro" | "compose" | "confirm" | "cancel" | null>(null); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<InvoiceDeliveryInput>({ mode: "send", contactIds: [], subject: "", message: "", attachmentIds: [] });
  const choices = useQuery({ queryKey: ["invoice-delivery-contacts", scope.actorId, scope.workspaceId, scope.revision, state.scenario, row.id], queryFn: ({ signal }) => store.choices(scope, signal), enabled: stage === "compose" || stage === "confirm", retry: false, gcTime: 0 });
  const client = choices.data?.clients.clients.find(value => value.id === row.clientId);
  const contacts = choices.data?.clients.contacts.filter(value => client?.contactIds.includes(value.id)) ?? [];
  const active = row.deliveries.find(value => value.mode === "schedule" && value.cancelledAt === null);
  // 기능 : 새 문서 입력에는 이전 발송/취소 안내와 날짜 오류를 폐기한다.
  useEffect(function discardFeedback() { if (dirty) { setNotice(""); setError(""); } }, [dirty]);
  // 기능 : 저장되지 않은 편집을 보존한 채 발송을 차단하고 달력 오류는 원본 문구로 알린다.
  function open(mode: "send" | "schedule") { setNotice(""); setError(""); mutation.cancel(); if (dirty) { setError("Save or cancel your invoice changes before sending or scheduling."); return; } try { if (mode === "schedule" && !active) invoiceScheduleTime(row.issued, store.now()); } catch (reason) { setError((reason as Error).message); return; } intent.current = crypto.randomUUID(); composing.current = false; setDraft({ mode, contactIds: [], subject: `Invoice #${row.number} from ${row.companyName || row.senderName}`, message: "", attachmentIds: [] }); setStage(active ? "cancel" : mode === "schedule" ? "intro" : "compose"); }
  // 기능 : 닫기는 초안과 진행 요청만 폐기하며 저장된 예약을 취소하지 않는다.
  function close() { mutation.cancel(); setStage(null); composing.current = false; setError(""); }
  // 기능 : 확인에서 입력으로 돌아갈 때 오류만 지우고 최초 입력·재시도 의도를 보존한다.
  function back() { if (mutation.pending) return; mutation.cancel(); setError(""); setStage("compose"); }
  // 기능 : 입력 변경은 새 제출 의도로 구분하되 같은 수신 ID의 재선택은 다른 입력을 보존한다.
  function change<K extends keyof InvoiceDeliveryInput>(key: K, value: InvoiceDeliveryInput[K]) { if (mutation.pending) return; mutation.cancel(); setError(""); setNotice(""); intent.current = crypto.randomUUID(); setDraft(previous => ({ ...previous, [key]: value })); }
  // 기능 : 사용자 선택 전에는 같은 고객의 기본 연락처를 실제 ID로 초기 제안한다.
  const selected = draft.contactIds.length ? draft.contactIds : client?.defaultContactId ? [client.defaultContactId] : [];
  // 기능 : 최종 확인만 목 저장을 실행하며 동일 시도의 실패 입력을 그대로 재시도한다.
  async function submit(event: FormEvent) { event.preventDefault(); if (composing.current || mutation.pending) return;
    if (stage === "intro") { setStage("compose"); return; }
    if (stage === "compose") { if (choices.isFetching || choices.isError || !contacts.length) return; setDraft({ ...draft, contactIds: selected }); setStage("confirm"); return; }
    const result = stage === "cancel" && active ? await mutation.run(signal => store.cancelSchedule(scope, row.id, active.id, intent.current, signal)) : await mutation.run(signal => store.deliver(scope, row.id, row.revision, draft, intent.current, signal));
    if (result) { onSaved(result); setStage(null); setNotice(stage === "cancel" ? "Auto-sending disabled locally." : draft.mode === "schedule" ? "Invoice scheduled locally. No email will be sent automatically." : "Invoice marked Sent locally. No email was sent."); }
  }
  // 기능 : 오류 안내만 닫고 문서와 입력 상태를 유지한다.
  function dismissError() { setError(""); }
  return { stage, back, error: error || mutation.error, notice, draft, selected, contacts, choices, active, open, close, change, submit, composing, pending: mutation.pending, dismissError };
}
