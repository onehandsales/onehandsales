import { copyContent } from "../model/invoice-content";
import { useRef, useState, type FormEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceDocument, InvoiceDetails } from "../model/invoice-types";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceMutation } from "./use-invoice-mutation";
// 기능 : 문서별 편집 초안과 저장 revision을 분리하고 조합·중복·실패 재시도를 제어한다.
export function useInvoiceDetails(initial: InvoiceDocument, scope: PreviewScope) {
  const { store } = useInvoiceStore(); const mutation = useInvoiceMutation(); const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState<InvoiceDetails>({ issued: initial.issued, due: initial.due, note: initial.note, taxId: initial.taxId, content: copyContent(initial.content) });
  const [dirty, setDirty] = useState(false); const [resetKey, setResetKey] = useState(0); const [notice, setNotice] = useState(""); const intent = useRef(crypto.randomUUID()); const composing = useRef(false);
  // 기능 : 새 입력은 저장 성공 안내와 이전 제출 의도를 폐기한다.
  function change<K extends keyof InvoiceDetails>(key: K, value: InvoiceDetails[K]) { if (mutation.pending) return; setDirty(true); setNotice(""); intent.current = crypto.randomUUID(); setDraft({ ...draft, [key]: value }); }
  // 기능 : 취소는 저장된 문서 값만 복원하고 저장 요청·오류를 폐기한다.
  function cancel() { mutation.cancel(); setDirty(false); setResetKey(value => value + 1); setDraft({ issued: saved.issued, due: saved.due, note: saved.note, taxId: saved.taxId, content: copyContent(saved.content) }); setNotice(""); intent.current = crypto.randomUUID(); composing.current = false; }
  // 기능 : 문서 초안 전체를 원자 저장하고 원본 기본값·서비스·입금 상태를 보존한다.
  async function submit(event: FormEvent) { event.preventDefault(); if (composing.current) return; setNotice(""); const result = await mutation.run(signal => store.updateDocument(scope, saved.id, saved.revision, draft, intent.current, signal)); if (result) { setSaved(result); setDirty(false); setDraft({ issued: result.issued, due: result.due, taxId: result.taxId, note: result.note, content: copyContent(result.content) }); setNotice("Invoice changes saved locally."); intent.current = crypto.randomUUID(); } }
  // 기능 : 발송/예약의 저장 결과를 같은 편집기에 반영하고 오래된 revision을 재사용하지 않는다.
  function acceptSaved(row: InvoiceDocument) { setSaved(row); setDraft({ issued: row.issued, due: row.due, note: row.note, taxId: row.taxId, content: copyContent(row.content) }); setDirty(false); setNotice(""); intent.current = crypto.randomUUID(); }
  return { acceptSaved, draft, saved, resetKey, dirty, change, submit, notice, composing, ...mutation, cancelDraft: cancel };
}
