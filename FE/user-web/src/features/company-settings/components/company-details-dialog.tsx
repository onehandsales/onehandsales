import { companyErrorCopy } from "@/features/company-settings/model/settings-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import "@/styles/company-settings.css";
import { useState } from "react";
import { useCompanyEditor } from "../hooks/use-company-editor";
import { AddressEditor } from "./address-editor";
import { LogoPicker } from "./logo-picker";
// 기능 : 주소·로고 하위 변경을 모달 초안에 모으고 바깥 Save에서만 같은 회사에 저장한다.
export function CompanyDetailsDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { t } = useLocale();
  const editor = useCompanyEditor(onSaved); const [addressOpen, setAddressOpen] = useState(false); const [readingLogo, setReadingLogo] = useState(false);
  // 기능 : 이전 방문의 모달 닫기가 새 방문의 회사 편집을 닫지 못하게 한다.
  function close() { if (editor.entry.isCurrent()) onClose(); }
  return <Dialog title={t({ key: "company.companyDetails" })} className="company-details-dialog" onClose={close} footer={editor.draft ? <><button type="submit" form="company-details-form" className="company-save" disabled={!editor.canEdit || editor.pending || readingLogo || addressOpen}>{editor.pending ? t({ key: "company.saving" }) : t({ key: "company.save" })}</button>{editor.pending && <button type="button" data-company-cancel="true" onClick={editor.cancel}>{t({ key: "company.cancelSave" })}</button>}</> : undefined}>
    {editor.loading ? <p role="status">{t({ key: "company.companyLoading" })}</p> : !editor.draft ? <div role="alert"><p>{companyErrorCopy(editor.error, { key: editor.draft ? "company.errGenericWrite" : "company.errGenericRead" }, t)}</p><button ref={editor.reloadButton} type="button" onClick={editor.reload}>{t({ key: "company.retryCompany" })}</button></div> : <form ref={editor.form} aria-describedby={editor.error ? "company-save-error" : undefined} id="company-details-form" noValidate onSubmit={event => editor.submit(event, addressOpen || readingLogo)} onCompositionStart={() => editor.setComposing(true)} onCompositionEnd={() => editor.setComposing(false)} onKeyDown={editor.keyDown}>
      <label>{t({ key: "company.askName" })}<input value={editor.draft.name} maxLength={120} disabled={!editor.canEdit || editor.pending} onChange={event => editor.edit({ name: event.target.value })} /></label>
      <p className="company-field-title">{t({ key: "company.askAddress" })}</p><AddressEditor key={`address:${editor.entry.key}`} value={editor.draft} disabled={!editor.canEdit || editor.pending} onSave={editor.edit} onEditing={setAddressOpen} />
      <LogoPicker key={`logo:${editor.entry.key}`} file={editor.draft.logo} disabled={!editor.canEdit || editor.pending} onChange={logo => editor.edit({ logo })} onBusy={setReadingLogo} />
      {!editor.canEdit && <p role="status">{t({ key: "company.companyReadonly" })}</p>}{editor.error && <p ref={editor.errorSummary} id="company-save-error" tabIndex={-1} role="alert" className="company-error">{companyErrorCopy(editor.error, { key: editor.draft ? "company.errGenericWrite" : "company.errGenericRead" }, t)}</p>}
    </form>}
  </Dialog>;
}
