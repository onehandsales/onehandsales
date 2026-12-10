import { Dialog } from "@/components/ui/dialog";
import "@/styles/company-settings.css";
import { useState } from "react";
import { useCompanyEditor } from "../hooks/use-company-editor";
import { AddressEditor } from "./address-editor";
import { LogoPicker } from "./logo-picker";
// 기능 : 주소·로고 하위 변경을 모달 초안에 모으고 바깥 Save에서만 같은 회사에 저장한다.
export function CompanyDetailsDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const editor = useCompanyEditor(onSaved); const [addressOpen, setAddressOpen] = useState(false); const [readingLogo, setReadingLogo] = useState(false);
  // 기능 : 이전 방문의 모달 닫기가 새 방문의 회사 편집을 닫지 못하게 한다.
  function close() { if (editor.entry.isCurrent()) onClose(); }
  return <Dialog title="Company Details" className="company-details-dialog" onClose={close} footer={editor.draft ? <><button type="submit" form="company-details-form" className="company-save" disabled={!editor.canEdit || editor.pending || readingLogo || addressOpen}>{editor.pending ? "Saving…" : "Save"}</button>{editor.pending && <button type="button" data-company-cancel="true" onClick={editor.cancel}>Cancel save</button>}</> : undefined}>
    {editor.loading ? <p role="status">Loading company…</p> : !editor.draft ? <div role="alert"><p>{editor.error}</p><button ref={editor.reloadButton} type="button" onClick={editor.reload}>Retry company</button></div> : <form ref={editor.form} aria-describedby={editor.error ? "company-save-error" : undefined} id="company-details-form" noValidate onSubmit={event => editor.submit(event, addressOpen || readingLogo)} onCompositionStart={() => editor.setComposing(true)} onCompositionEnd={() => editor.setComposing(false)} onKeyDown={editor.keyDown}>
      <label>What is the name of your company?<input value={editor.draft.name} maxLength={120} disabled={!editor.canEdit || editor.pending} onChange={event => editor.edit({ name: event.target.value })} /></label>
      <p className="company-field-title">What is your address?</p><AddressEditor key={`address:${editor.entry.key}`} value={editor.draft} disabled={!editor.canEdit || editor.pending} onSave={editor.edit} onEditing={setAddressOpen} />
      <LogoPicker key={`logo:${editor.entry.key}`} file={editor.draft.logo} disabled={!editor.canEdit || editor.pending} onChange={logo => editor.edit({ logo })} onBusy={setReadingLogo} />
      {!editor.canEdit && <p role="status">This member can view company details. Editing is reserved for the owner.</p>}{editor.error && <p ref={editor.errorSummary} id="company-save-error" tabIndex={-1} role="alert" className="company-error">{editor.error}</p>}
    </form>}
  </Dialog>;
}
