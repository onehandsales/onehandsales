import { Link } from "react-router-dom";
import type { ChangeEvent, MouseEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceEditor } from "../hooks/use-invoice-editor";
import type { InvoicePresentation, SavedSetting } from "../model/invoice-types";
import { InvoicePreview } from "./invoice-preview";

const options = [
  ["lockAttachments", "Lock attachments until invoice is paid", "Attachments can be downloaded only after paid in full"],
  ["partialPayments", "Allow partial payments on invoices", "Card payments using Stripe & Bonsai Payments only"],
  ["tipping", "Allow tipping after invoice is paid", "Card payments using Stripe & Bonsai Payments only"],
  ["projectName", "Show project name on client invoices", "Only visible when an invoice is sent"],
  ["hideUnits", "Hide 'units' field on invoice items", "Display invoice line items with flat rates"],
  ["preciseRate", "Use 3 decimal values on invoice 'rate'", "Only invoice line item rates (ie $0.002 per word)"],
  ["otherPayment", "Show 'other' payment method option", "Displayed alongside any online payment methods"],
] as const;
// 기능 : 전체 화면 설정의 초안·데모 미리보기와 저장·닫기를 단일 모달에 배치한다.
export function InvoiceSettings({ initial, scope, editable, onClose, onSaved, available }: { initial: SavedSetting<InvoicePresentation>; scope: PreviewScope; editable: boolean; onClose: () => void; onSaved: (id: string) => void; available: () => boolean }) {
  const { store } = useInvoiceStore();
  // 기능 : 표현 설정 저장을 기존 문서값 변경 없이 위임한다.
  function save(input: SavedSetting<InvoicePresentation>, intent: string, signal: AbortSignal) { return store.savePresentation(scope, input, intent, signal); }
  const editor = useInvoiceEditor(initial, save, onSaved, onClose, () => editable && available()); const value = editor.draft.values;
  // 기능 : 체크박스의 명시적 선택만 초안에 반영한다.
  function toggle(event: ChangeEvent<HTMLInputElement>) { editor.edit({ [event.currentTarget.name]: event.currentTarget.checked }); }
  // 기능 : 이전 설정 열기에서 남은 브랜드 이동은 현재 방문을 바꾸지 않는다.
  function openBranding(event: MouseEvent<HTMLAnchorElement>) { if (!editor.current()) event.preventDefault(); }
  return <Dialog className="invoice-settings-dialog" title="Invoice Settings" onClose={editor.close}>
    <form ref={editor.form} onSubmit={editor.submit} {...editor.formEvents} data-settings-id={editor.draft.id}><header className="invoice-settings-actions"><p>Changes will be apply to both previously and newly created invoices.</p><button type="button" onClick={editor.close}>Close</button><button className="invoice-primary" type="submit" disabled={!editable || editor.pending || !available()}>{editor.pending ? "Saving…" : "Save Changes"}</button></header>
      <div className="invoice-settings-grid"><div className="invoice-settings-controls">{editor.error && <p role="alert" tabIndex={-1} data-save-error>{editor.error}</p>}<fieldset disabled={!editable || editor.pending || !available()}>
        <h3>Invoice Layout</h3><div className="invoice-segments" aria-label="Invoice layout">{(["Studio", "Foundation", "Classic"] as const).map(layout => <button key={layout} type="button" aria-pressed={value.layout === layout} onClick={() => editor.edit({ layout })}>{layout}</button>)}</div><Link onClick={openBranding} to="/app/settings/branding">Update Branding</Link>
        <h3>Payment Page Layout</h3><div className="invoice-segments">{(["Side-By-Side", "Single-Column"] as const).map(paymentLayout => <button key={paymentLayout} type="button" aria-pressed={value.paymentLayout === paymentLayout} onClick={() => editor.edit({ paymentLayout })}>{paymentLayout === "Side-By-Side" ? "▥" : "▤"}<br />{paymentLayout}</button>)}</div><span className="invoice-muted">Learn More</span>
        <h3>Timesheet Display</h3><select aria-label="Timesheet Display" value="link" disabled><option value="link">Show link to timesheet on invoices</option></select>
        <div className="invoice-display-options">{options.map(([key, label, hint]) => <label key={key}><input type="checkbox" name={key} checked={value[key]} onChange={toggle} /><span>{label}<small>{hint}</small></span></label>)}</div>
      </fieldset>{!editable && <p>Only the workspace owner can edit these settings.</p>}</div><div className="invoice-preview-pane"><InvoicePreview value={value} /></div></div>
    </form>
  </Dialog>;
}
