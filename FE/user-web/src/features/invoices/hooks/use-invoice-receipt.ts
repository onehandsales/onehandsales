import { useRef, useState, type FormEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceDocument } from "../model/invoice-types";
import { validateReceipt, type InvoiceReceiptInput } from "../model/invoice-receipt";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceMutation } from "./use-invoice-mutation";
// 기능 : 수동 입금 초안·확인·실패 재시도를 모달 수명에 소유하고 확인 전 Paid를 변경하지 않는다.
export function useInvoiceReceipt(row: InvoiceDocument, scope: PreviewScope, onSaved: (row: InvoiceDocument) => void, onClose: () => void) {
  const { store } = useInvoiceStore(); const mutation = useInvoiceMutation(); const composing = useRef(false); const intent = useRef(crypto.randomUUID());
  const [confirm, setConfirm] = useState(false); const [error, setError] = useState(""); const [full, setFull] = useState(true);
  const [draft, setDraft] = useState<InvoiceReceiptInput>(() => ({ amount: ((row.totalMinor - row.paidMinor) / 100).toFixed(2), method: "bank", day: new Date(store.now()).toISOString().slice(0, 10), note: "", notify: false, message: "" }));
  // 기능 : 수정은 새 시도로 분리하며 알림을 꺼도 입력 중 메시지는 같은 초안에서 보존한다.
  function change<K extends keyof InvoiceReceiptInput>(key: K, value: InvoiceReceiptInput[K]) { if (mutation.pending) return; mutation.cancel(); setError(""); intent.current = crypto.randomUUID(); setDraft(previous => ({ ...previous, [key]: value })); }
  // 기능 : 완납 선택은 현재 잔액을 제안하고 부분납은 명시적으로 금액 입력을 허용한다.
  function mode(value: boolean) { setFull(value); if (value) change("amount", ((row.totalMinor - row.paidMinor) / 100).toFixed(2)); }
  // 기능 : 검증 확인과 실제 목 기록을 분리하고 성공한 문서/영수증만 부모에 전달한다.
  async function submit(event: FormEvent) { event.preventDefault(); if (composing.current || mutation.pending) return; setError("");
    try { validateReceipt(row, draft, store.now()); } catch (reason) { setError((reason as Error).message); return; }
    if (!confirm) { setConfirm(true); return; }
    const result = await mutation.run(signal => store.recordPayment(scope, row.id, row.revision, draft, intent.current, signal)); if (result) { onSaved(result); onClose(); }
  }
  // 기능 : 취소/이탈은 입금 요청을 중단하고 아직 저장되지 않은 입력만 폐기한다.
  function close() { mutation.cancel(); composing.current = false; onClose(); }
  // 기능 : 재검토는 오류만 폐기하고 입금액·메모·동일 재시도 의도는 보존한다.
  function back() { if (mutation.pending) return; mutation.cancel(); setError(""); setConfirm(false); }
  return { draft, change, full, mode, confirm, back, submit, close, composing, pending: mutation.pending, error: error || mutation.error };
}
