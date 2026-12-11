import { useLocale } from "@/lib/i18n/use-locale";
import { Link } from "react-router-dom";
import type { ChangeEvent, MouseEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useInvoiceStore } from "../data/invoice-context";
import { useInvoiceEditor } from "../hooks/use-invoice-editor";
import type { InvoicePresentation, SavedSetting } from "../model/invoice-types";
import { InvoicePreview } from "./invoice-preview";

const options = [
  ["lockAttachments", "invoice.optionLock"],
  ["partialPayments", "invoice.optionPartial"],
  ["tipping", "invoice.optionTip"],
  ["projectName", "invoice.optionProject"],
  ["hideUnits", "invoice.optionHide"],
  ["preciseRate", "invoice.optionPrecise"],
  ["otherPayment", "invoice.optionOther"],
] as const;
// 기능 : 전체 화면 설정의 초안·데모 미리보기와 저장·닫기를 단일 모달에 배치한다.
export function InvoiceSettings({ initial, scope, editable, onClose, onSaved, available }: { initial: SavedSetting<InvoicePresentation>; scope: PreviewScope; editable: boolean; onClose: () => void; onSaved: (id: string) => void; available: () => boolean }) {
  const { t, locale } = useLocale();
  const { store } = useInvoiceStore();
  // 기능 : 표현 설정 저장을 기존 문서값 변경 없이 위임한다.
  function save(input: SavedSetting<InvoicePresentation>, intent: string, signal: AbortSignal) { return store.savePresentation(scope, input, intent, signal); }
  const editor = useInvoiceEditor(initial, save, onSaved, onClose, () => editable && available()); const value = editor.draft.values;
  // 기능 : 체크박스의 명시적 선택만 초안에 반영한다.
  function toggle(event: ChangeEvent<HTMLInputElement>) { editor.edit({ [event.currentTarget.name]: event.currentTarget.checked }); }
  // 기능 : 이전 설정 열기에서 남은 브랜드 이동은 현재 방문을 바꾸지 않는다.
  function openBranding(event: MouseEvent<HTMLAnchorElement>) { if (!editor.current()) event.preventDefault(); }
  return <Dialog className="invoice-settings-dialog" title={t({ key: "invoice.settingsTitle" })} onClose={editor.close}>
    <form ref={editor.form} onSubmit={editor.submit} {...editor.formEvents} data-settings-id={editor.draft.id}><header className="invoice-settings-actions"><p>{t({ key: "invoice.settingsHint" })}</p><button type="button" onClick={editor.close}>{t({ key: "invoice.close" })}</button><button className="invoice-primary" type="submit" disabled={!editable || editor.pending || !available()}>{t({ key: editor.pending ? "invoice.save" : "invoice.saveChanges" })}</button></header>
      <div className="invoice-settings-grid"><div className="invoice-settings-controls">{editor.error && <p role="alert" tabIndex={-1} data-save-error>{locale === "en" ? editor.error : t({ key: "invoice.saveError" })}</p>}<fieldset disabled={!editable || editor.pending || !available()}>
        <h3>{t({ key: "invoice.layout" })}</h3><div className="invoice-segments" aria-label={t({ key: "invoice.layout" })}>{(["Studio", "Foundation", "Classic"] as const).map(layout => <button key={layout} type="button" aria-pressed={value.layout === layout} onClick={() => editor.edit({ layout })}>{layout}</button>)}</div><Link onClick={openBranding} to="/app/settings/branding">{t({ key: "invoice.branding" })}</Link>
        <h3>{t({ key: "invoice.paymentLayout" })}</h3><div className="invoice-segments">{(["Side-By-Side", "Single-Column"] as const).map(paymentLayout => <button key={paymentLayout} type="button" aria-pressed={value.paymentLayout === paymentLayout} onClick={() => editor.edit({ paymentLayout })}>{paymentLayout === "Side-By-Side" ? "▥" : "▤"}<br />{t({ key: paymentLayout === "Side-By-Side" ? "invoice.sideLayout" : "invoice.singleLayout" })}</button>)}</div>
        <h3>{t({ key: "invoice.timesheetDisplay" })}</h3><select aria-label={t({ key: "invoice.timesheetDisplay" })} value="link" disabled><option value="link">{t({ key: "invoice.timesheetLink" })}</option></select>
        <div className="invoice-display-options">{options.map(([key, label]) => <label key={key}><input type="checkbox" name={key} checked={value[key]} onChange={toggle} /><span>{t({ key: label })}</span></label>)}</div>
      </fieldset>{!editable && <p>{t({ key: "invoice.settingsOwner" })}</p>}</div><div className="invoice-preview-pane"><InvoicePreview value={value} /></div></div>
    </form>
  </Dialog>;
}
