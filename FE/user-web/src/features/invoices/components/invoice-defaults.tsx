import { useLocale } from "@/lib/i18n/use-locale";
import { invoiceDefaultErrors } from "../model/invoice-values";
import type { ChangeEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceEditor } from "../hooks/use-invoice-editor";
import type { InvoiceDefaults, SavedSetting } from "../model/invoice-types";

const fields = [
  { key: "lateFee", label: "invoice.lateFeeDefault", placeholder: "0.0" },
  { key: "taxRate", label: "invoice.taxRateDefault", placeholder: "0.0" },
  { key: "dueDays", label: "invoice.dueDaysDefault", placeholder: "30" },
  { key: "taxId", label: "invoice.taxIdDefault", placeholder: "TAX-123" },
  { key: "note", label: "invoice.noteDefault", placeholder: "" },
] as const;
// 기능 : 새 문서용 기본값의 입력·취소·명시적 저장만 표시한다.
export function InvoiceDefaultsEditor({ initial, scope, editable, onClose, onSaved, onFeedbackReset, available }: { initial: SavedSetting<InvoiceDefaults>; scope: PreviewScope; editable: boolean; onClose: () => void; onSaved: (id: string) => void; onFeedbackReset: () => void; available: () => boolean }) {
  const { t, locale } = useLocale();
  const { store } = useInvoiceStore();
  // 기능 : 이전 저장 안내를 폐기한 뒤 현재 기본값 저장을 주입한 저장소 경계에 위임한다.
  function save(input: SavedSetting<InvoiceDefaults>, intent: string, signal: AbortSignal) { onFeedbackReset(); return store.saveDefaults(scope, input, intent, signal); }
  const editor = useInvoiceEditor(initial, save, onSaved, onClose, () => editable && available(), invoiceDefaultErrors);
  // 기능 : 새 입력은 이전 성공 안내를 폐기하고 필드 이름에 해당하는 초안만 갱신한다.
  function change(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) { const key = event.currentTarget.name as keyof InvoiceDefaults; if (editor.edit({ [key]: event.currentTarget.value })) onFeedbackReset(); }
  // 기능 : 수수료 부담 초안을 바꿀 때 이전 성공 안내를 폐기하고 실제 결제와 분리한다.
  function changeFees(event: ChangeEvent<HTMLInputElement>) { if (editor.edit({ clientPaysFees: event.currentTarget.checked })) onFeedbackReset(); }
  return <form ref={editor.form} className="invoice-defaults" onSubmit={editor.submit} {...editor.formEvents} data-settings-id={editor.draft.id}>
    <header><div><h2>{t({ key: "invoice.defaultsTitle" })}</h2><p>{t({ key: "invoice.defaultsHint" })}</p></div><button type="submit" className="invoice-primary" disabled={!editable || editor.pending || !available()}>{t({ key: editor.pending ? "invoice.save" : "invoice.saveChanges" })}</button></header>
    {editor.error && <p role="alert" tabIndex={-1} data-save-error>{locale === "en" ? editor.error : t({ key: "invoice.formError" })}</p>}
    <fieldset disabled={!editable || editor.pending || !available()}><div className="invoice-default-fees"><h3>{t({ key: "invoice.feeTitle" })}</h3><p>{t({ key: "invoice.feeHint" })}</p><label><input type="checkbox" checked={editor.draft.values.clientPaysFees} onChange={changeFees} />{t({ key: "invoice.feeToggle" })}</label></div>
      {fields.map(field => <div className={`invoice-default-row${field.key === "note" ? " invoice-default-note" : ""}`} key={field.key}><div><label htmlFor={`invoice-${field.key}`}>{t({ key: field.label })}</label></div>{field.key === "note" ? <textarea aria-invalid={!!editor.errors[field.key]} aria-describedby={editor.errors[field.key] ? `invoice-${field.key}-error` : undefined} id={`invoice-${field.key}`} name={field.key} value={editor.draft.values[field.key]} placeholder={t({ key: "invoice.thanks" })} onChange={change} maxLength={5000} /> : <input aria-invalid={!!editor.errors[field.key]} aria-describedby={editor.errors[field.key] ? `invoice-${field.key}-error` : undefined} id={`invoice-${field.key}`} name={field.key} value={editor.draft.values[field.key]} placeholder={field.placeholder} onChange={change} inputMode={field.key === "taxId" ? "text" : field.key === "dueDays" ? "numeric" : "decimal"} maxLength={field.key === "taxId" ? 100 : 20} />}{editor.errors[field.key] && <p id={`invoice-${field.key}-error`} role="alert">{locale === "en" ? editor.errors[field.key] : t({ key: "invoice.formError" })}</p>}</div>)}
    </fieldset><footer><button type="button" onClick={editor.close}>{t({ key: "invoice.cancel" })}</button>{!editable && <p>{t({ key: "invoice.settingsOwner" })}</p>}</footer>
  </form>;
}
