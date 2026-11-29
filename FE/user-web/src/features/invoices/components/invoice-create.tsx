import { useEffect, useRef } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { InvoiceCreateDraft, InvoiceDocument } from "../model/invoice-types";
import { useInvoiceCreation } from "../hooks/use-invoice-creation";
// 기능 : 원본 생성 모달의 유형·고객·프로젝트·종료 조건을 저장 전 초안으로 표시한다.
export function InvoiceCreate({ scope, projectId, onClose, onCreated }: { scope: PreviewScope; projectId: string | null; onClose(): void; onCreated(row: InvoiceDocument): void }) {
  const flow = useInvoiceCreation(scope, projectId, onCreated); const draft = flow.draft; const error = useRef<HTMLParagraphElement>(null);
  // 기능 : 검증·저장 실패는 초점 가능한 오류 설명으로 연결한다.
  useEffect(function focusError() { if (flow.error) error.current?.focus(); }, [flow.error]);
  // 기능 : 닫기와 이탈은 진행 생성 요청을 취소하고 저장 전 초안을 폐기한다.
  function close() { flow.cancel(); onClose(); }
  return <Dialog className="invoice-create-dialog" title="New Invoice" onClose={close}>
    {flow.choices.isPending ? <p role="status">Loading clients and projects…</p> : flow.choices.isError ? <p role="alert">{flow.choices.error.message}<button onClick={() => void flow.choices.refetch()}>Retry invoice choices</button></p> : <form aria-describedby={flow.error ? "invoice-create-error" : undefined} onSubmit={flow.submit} onCompositionStart={() => { flow.composing.current = true; }} onCompositionEnd={() => { flow.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || flow.composing.current)) event.preventDefault(); }}>
      <fieldset disabled={flow.pending}><div className="invoice-create-pair"><label>Invoice Type<select aria-label="Invoice Type" value={draft.kind} onChange={event => flow.change("kind", event.target.value as InvoiceCreateDraft["kind"])}><option value="single">Single Invoice</option><option value="recurring">Recurring Invoice</option><option value="subscription">Subscription Invoice</option></select></label>{draft.kind !== "single" && <label><span className="sr-only">Repeat schedule</span><select aria-label="Repeat schedule" value={`${draft.interval}:${draft.unit}`} onChange={event => flow.schedule(event.target.value)}><option value="1:weeks">Every week</option><option value="2:weeks">Every two weeks</option><option value="1:months">Every month</option></select></label>}</div>
      <label>Client<select aria-label="Invoice client" value={draft.clientId} onChange={event => flow.change("clientId", event.target.value)}><option value="">Select client</option>{flow.choices.data?.clients.clients.map(client => <option key={client.id} value={client.id}>{client.displayName}</option>)}</select></label>
      {draft.clientId === `${scope.workspaceId}:client-sample` && <p className="invoice-sample-notice">Send your invoice to your sample client and it will be marked as paid automatically.<small>Recorded sample guidance. This local preview creates drafts only.</small></p>}
      <label>Project<select aria-label="Invoice project" value={draft.projectId} onChange={event => flow.change("projectId", event.target.value)}><option value="">Select project</option>{flow.choices.data?.projects.filter(row => row.clientId === draft.clientId).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      {draft.kind !== "single" && <div className="invoice-create-pair"><label>Invoice Until<select aria-label="Invoice Until" value={draft.end} onChange={event => flow.change("end", event.target.value as "date" | "manual")}><option value="manual">I manually stop it</option><option value="date">A specific date</option></select></label>{draft.end === "date" && <label>Repeat until<input aria-label="Repeat until" placeholder="YYYY-MM-DD" value={draft.until} onChange={event => flow.change("until", event.target.value)} /></label>}</div>}
      <details><summary>Invoice dates</summary><div className="invoice-create-pair"><label>Issued On<input aria-label="Invoice issue date" placeholder="YYYY-MM-DD" value={draft.issued} onChange={event => flow.change("issued", event.target.value)} /></label><label>Due Date<input aria-label="Invoice due date" placeholder="YYYY-MM-DD" value={draft.due} onChange={event => flow.change("due", event.target.value)} /></label></div></details>
      </fieldset>{flow.error && <p ref={error} tabIndex={-1} role="alert" id="invoice-create-error">{flow.error}</p>}<button className="invoice-primary" type="submit" disabled={flow.pending} aria-describedby={flow.error ? "invoice-create-error" : undefined}>{flow.pending ? "Creating…" : "Create Invoice"}</button>
    </form>}
  </Dialog>;
}
