import { invoiceDefaultErrors } from "../model/invoice-values";
import type { ChangeEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceEditor } from "../hooks/use-invoice-editor";
import type { InvoiceDefaults, SavedSetting } from "../model/invoice-types";

const fields = [
  { key: "lateFee", label: "Default Late Fee (%)", description: "Late fees are added to the invoice total the day after a due date has passed, then every month thereafter.", placeholder: "0.0" },
  { key: "taxRate", label: "Default Tax Rate (%)", description: "Additional taxes are calculated based on the invoice subtotal minus any applied discounts.", placeholder: "0.0" },
  { key: "dueDays", label: "Days Until Due", description: "The default days after the invoice issued date before it is overdue. Bonsai's default setting is 1 month.", placeholder: "30" },
  { key: "taxId", label: "VAT / Tax ID Number", description: "If you require a VAT/Tax ID Number, you can set your default value for new invoices.", placeholder: "TAX-123" },
  { key: "note", label: "Default Note", description: "", placeholder: "Thank you for your business" },
] as const;
// 기능 : 새 문서용 기본값의 입력·취소·명시적 저장만 표시한다.
export function InvoiceDefaultsEditor({ initial, scope, editable, onClose, onSaved, onFeedbackReset, available }: { initial: SavedSetting<InvoiceDefaults>; scope: PreviewScope; editable: boolean; onClose: () => void; onSaved: (id: string) => void; onFeedbackReset: () => void; available: () => boolean }) {
  const { store } = useInvoiceStore();
  // 기능 : 이전 저장 안내를 폐기한 뒤 현재 기본값 저장을 주입한 저장소 경계에 위임한다.
  function save(input: SavedSetting<InvoiceDefaults>, intent: string, signal: AbortSignal) { onFeedbackReset(); return store.saveDefaults(scope, input, intent, signal); }
  const editor = useInvoiceEditor(initial, save, onSaved, onClose, () => editable && available(), invoiceDefaultErrors);
  // 기능 : 새 입력은 이전 성공 안내를 폐기하고 필드 이름에 해당하는 초안만 갱신한다.
  function change(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) { const key = event.currentTarget.name as keyof InvoiceDefaults; if (editor.edit({ [key]: event.currentTarget.value })) onFeedbackReset(); }
  // 기능 : 수수료 부담 초안을 바꿀 때 이전 성공 안내를 폐기하고 실제 결제와 분리한다.
  function changeFees(event: ChangeEvent<HTMLInputElement>) { if (editor.edit({ clientPaysFees: event.currentTarget.checked })) onFeedbackReset(); }
  return <form ref={editor.form} className="invoice-defaults" onSubmit={editor.submit} {...editor.formEvents} data-settings-id={editor.draft.id}>
    <header><div><h2>Invoice Defaults</h2><p>Changing the default values for invoices created in the future.</p></div><button type="submit" className="invoice-primary" disabled={!editable || editor.pending || !available()}>{editor.pending ? "Saving…" : "Save Changes"}</button></header>
    {editor.error && <p role="alert" tabIndex={-1} data-save-error>{editor.error}</p>}
    <fieldset disabled={!editable || editor.pending || !available()}><div className="invoice-default-fees"><h3>Processing Fees</h3><p>Only available when client pays via Bonsai Payments, Stripe (credit card or ACH) or PayPal.</p><label><input type="checkbox" checked={editor.draft.values.clientPaysFees} onChange={changeFees} /> Client will pay transaction fees on payments</label></div>
      {fields.map(field => <div className={`invoice-default-row${field.key === "note" ? " invoice-default-note" : ""}`} key={field.key}><div><label htmlFor={`invoice-${field.key}`}>{field.label}</label><p>{field.description}</p></div>{field.key === "note" ? <textarea aria-invalid={!!editor.errors[field.key]} aria-describedby={editor.errors[field.key] ? `invoice-${field.key}-error` : undefined} id={`invoice-${field.key}`} name={field.key} value={editor.draft.values[field.key]} placeholder={field.placeholder} onChange={change} maxLength={5000} /> : <input aria-invalid={!!editor.errors[field.key]} aria-describedby={editor.errors[field.key] ? `invoice-${field.key}-error` : undefined} id={`invoice-${field.key}`} name={field.key} value={editor.draft.values[field.key]} placeholder={field.placeholder} onChange={change} inputMode={field.key === "taxId" ? "text" : field.key === "dueDays" ? "numeric" : "decimal"} maxLength={field.key === "taxId" ? 100 : 20} />}{editor.errors[field.key] && <p id={`invoice-${field.key}-error`} role="alert">{editor.errors[field.key]}</p>}</div>)}
    </fieldset><footer><button type="button" onClick={editor.close}>Cancel</button>{!editable && <p>Only the workspace owner can edit these settings.</p>}</footer>
  </form>;
}
