import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useRef } from "react";
import { invoiceIssueLabel } from "../model/invoice-copy";
import { useInvoiceCreation } from "../hooks/use-invoice-creation";
import type { InvoiceCreateDraft,InvoiceDocument } from "../model/invoice-types";
// 기능 : 원본 생성 모달의 유형·고객·프로젝트·종료 조건을 저장 전 초안으로 표시한다.
export function InvoiceCreate({ scope, projectId, clientId, onClose, onCreated }: { scope: PreviewScope; projectId: string | null; clientId?: string | null; onClose(): void; onCreated(row: InvoiceDocument): void }) {
  const { t, locale } = useLocale();
  const flow = useInvoiceCreation(scope, projectId, onCreated, clientId); const draft = flow.draft; const closeKey = useRef<string | null>(null);
  // 기능 : 명시 닫기만 현재 열기를 끝내고 실제 복귀 이력을 기록한다.
  function close() { if (flow.close()) { onClose(); closeKey.current = flow.entry.source.getKey(); } }
  // 기능 : 다른 이력으로 이동한 닫기 완료는 새 화면의 초점을 변경하지 않는다.
  function canRestoreFocus() { return closeKey.current !== null && flow.entry.source.getKey() === closeKey.current; }
  return <Dialog className="invoice-create-dialog" title={t({ key: "invoice.new" })} onClose={close} canRestoreFocus={canRestoreFocus}>
    {flow.choices.isPending ? <p ref={flow.status} tabIndex={-1} role="status">{t({ key: "invoice.selectLoading" })}</p> : flow.choices.isError ? <p ref={flow.status} tabIndex={-1} role="alert">{locale === "en" ? flow.choices.error.message : t({ key: "invoice.readError" })}<button type="button" onClick={() => void flow.retry()}>{t({ key: "invoice.retryChoices" })}</button></p> : <form ref={flow.form} aria-describedby={flow.error ? "invoice-create-error" : undefined} onSubmit={flow.submit} {...flow.formEvents}>
      <fieldset disabled={flow.pending || flow.choices.isFetching}><div className="invoice-create-pair"><label>{t({ key: "invoice.kind" })}<select aria-label={t({ key: "invoice.kind" })} {...flow.field("kind")} value={draft.kind} onChange={event => flow.change("kind", event.target.value as InvoiceCreateDraft["kind"])}><option value="single">{t({ key: "invoice.single" })}</option><option value="recurring">{t({ key: "invoice.recurring" })}</option><option value="subscription">{t({ key: "invoice.subscription" })}</option></select></label>{draft.kind !== "single" && <label><span className="sr-only">{t({ key: "invoice.schedule" })}</span><select aria-label={t({ key: "invoice.schedule" })} value={`${draft.interval}:${draft.unit}`} onChange={event => flow.schedule(event.target.value)}><option value="1:weeks">{t({ key: "invoice.weekly" })}</option><option value="2:weeks">{t({ key: "invoice.fortnight" })}</option><option value="1:months">{t({ key: "invoice.monthly" })}</option></select></label>}</div>
      <label>{t({ key: "invoice.client" })}<select aria-label={t({ key: "invoice.clientName" })} {...flow.field("clientId")} value={draft.clientId} onChange={event => flow.change("clientId", event.target.value)}><option value="">{t({ key: "invoice.selectClient" })}</option>{flow.choices.data?.clients.clients.map(client => <option key={client.id} value={client.id}>{client.displayName}</option>)}</select></label>
      <label>{t({ key: "invoice.project" })}<select aria-label={t({ key: "invoice.projectName" })} {...flow.field("projectId")} value={draft.projectId} onChange={event => flow.change("projectId", event.target.value)}><option value="">{t({ key: "invoice.selectProject" })}</option>{flow.choices.data?.projects.filter(row => row.clientId === draft.clientId).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      {draft.kind !== "single" && <div className="invoice-create-pair"><label>{t({ key: "invoice.untilLabel" })}<select aria-label={t({ key: "invoice.untilLabel" })} value={draft.end} onChange={event => flow.change("end", event.target.value as "date" | "manual")}><option value="manual">{t({ key: "invoice.manual" })}</option><option value="date">{t({ key: "invoice.specific" })}</option></select></label>{draft.end === "date" && <label>{t({ key: "invoice.until" })}<input aria-label={t({ key: "invoice.until" })} {...flow.field("until")} placeholder="YYYY-MM-DD" value={draft.until} onChange={event => flow.change("until", event.target.value)} /></label>}</div>}
      <details><summary>{t({ key: "invoice.dates" })}</summary><div className="invoice-create-pair"><label>{t({ key: "invoice.issued" })}<input aria-label={t({ key: "invoice.issueInput" })} {...flow.field("issued")} placeholder="YYYY-MM-DD" value={draft.issued} onChange={event => flow.change("issued", event.target.value)} /></label><label>{t({ key: "invoice.due" })}<input aria-label={t({ key: "invoice.dueInput" })} {...flow.field("due")} placeholder="YYYY-MM-DD" value={draft.due} onChange={event => flow.change("due", event.target.value)} /></label></div></details>
      </fieldset>{flow.error && <p data-create-error tabIndex={-1} role="alert" id="invoice-create-error">{locale === "en" ? flow.error : t({ key: invoiceIssueLabel(flow.error) })}</p>}<footer className="invoice-dialog-actions">
        <Button variant="secondary" onClick={close}>{t({ key: "invoice.cancel" })}</Button>
        <Button className="invoice-primary" type="submit" pending={flow.pending} pendingLabel={{ key: "invoice.creating" }}
          aria-describedby={flow.error ? "invoice-create-error" : undefined}>{t({ key: "invoice.create" })}</Button>
      </footer>
    </form>}
  </Dialog>;
}
