import { AccountNavigation } from "@/features/company-settings";
import { SettingsNavigation } from "@/features/company-settings";
import { useState } from "react";
import { Link } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useCompanyEditor } from "@/features/company-settings/hooks/use-company-editor";
import { AddressEditor } from "@/features/company-settings/components/address-editor";
import { LogoPicker } from "@/features/company-settings/components/logo-picker";
import { CompanyTools } from "@/features/company-settings/components/company-controls";
import { companyCountries } from "@/features/company-settings/model/settings-types";
import "@/styles/company-settings.css";
// 기능 : 같은 회사의 이름·주소·공개 프로필 초안과 저장 결과를 관찰된 설정 화면에 연결한다.
export function CompanySettingsPage() {
  const editor = useCompanyEditor(); const { state: preview } = usePreviewEnvironment(); const [addressOpen, setAddressOpen] = useState(false); const [readingLogo, setReadingLogo] = useState(false); const draft = editor.draft;
  return <section className="company-settings"><SettingsNavigation />
    <div className="company-settings-layout"><AccountNavigation />
      <div className="company-settings-panel"><header><h2>Company Settings</h2><button form="company-settings-form" type="submit" className="company-save" disabled={!draft || !editor.canEdit || editor.pending || readingLogo || addressOpen}>{editor.pending ? "Saving…" : "Save Changes"}</button></header>
        {editor.loading ? <p className="company-read-state" role="status">Loading company…</p> : !draft ? <div className="company-read-state" role="alert"><h3>{editor.readKind === "missing" ? "No company details" : editor.readKind === "denied" ? "Company access unavailable" : "Company could not be loaded"}</h3><p>{editor.error}</p><button ref={editor.reloadButton} type="button" onClick={editor.reload}>Retry company</button></div> : <form ref={editor.form} aria-describedby={editor.error ? "company-save-error" : undefined} id="company-settings-form" noValidate onSubmit={event => editor.submit(event, addressOpen || readingLogo)} onCompositionStart={() => editor.setComposing(true)} onCompositionEnd={() => editor.setComposing(false)} onKeyDown={editor.keyDown}>
          {!editor.canEdit && <p role="status" className="company-readonly">This local member can view company details. Editing is reserved for the owner.</p>}
          <fieldset disabled={!editor.canEdit || editor.pending}><div className="company-settings-row"><label>Company Name<input aria-label="Company Name" aria-describedby="company-name-hint" value={draft.name} maxLength={120} onChange={event => editor.edit({ name: event.target.value })} /><small id="company-name-hint">If left blank we’ll use your name as the company name.</small></label><label>Company Contact<select value={draft.contactId} onChange={() => {}}><option value={draft.contactId}>{preview.session?.name}</option></select></label></div>
          <div className="company-settings-row profile-row"><div><p className="company-field-title" id="public-profile-label">Public Profile</p><div role="group" aria-labelledby="public-profile-label" className="company-profile-toggle"><button type="button" aria-pressed={draft.publicProfile} onClick={() => editor.edit({ publicProfile: true })}>Enabled</button><button type="button" aria-pressed={!draft.publicProfile} onClick={() => editor.edit({ publicProfile: false })}>Disabled</button></div></div><label><span>Profile URL <Link to={"/u/" + encodeURIComponent(editor.savedSlug)}>View Profile ↗</Link></span><span className="company-profile-url"><span title="Recorded prefix; View Profile opens the local /u/ route">hellobonsai.com/u/</span><input aria-label="Profile URL slug" value={draft.slug} maxLength={60} spellCheck={false} onChange={event => editor.edit({ slug: event.target.value })} /></span></label></div>
          <div className="company-settings-row address-row"><label>Country<select value={draft.country} onChange={event => editor.edit({ country: event.target.value })}>{companyCountries.map(value => <option key={value}>{value}</option>)}</select></label><div><p className="company-field-title">Full Address</p><p className="company-field-hint">Displayed on invoices and proposals</p><AddressEditor key={editor.entry.key} fullCountry value={draft} disabled={!editor.canEdit || editor.pending} onSave={editor.edit} onEditing={setAddressOpen} /></div></div>
          <div className="company-settings-logo"><LogoPicker key={editor.entry.key} file={draft.logo} disabled={!editor.canEdit || editor.pending} onChange={logo => editor.edit({ logo })} onBusy={setReadingLogo} /><p>Currency: <strong>{draft.currency}</strong>. Country changes do not convert currency.</p></div></fieldset>
          {editor.error && <p ref={editor.errorSummary} id="company-save-error" tabIndex={-1} role="alert" className="company-error">{editor.error}</p>}<div className="company-edit-actions"><button ref={editor.reloadButton} type="button" onClick={editor.reload}>Discard changes</button>{editor.pending && <button type="button" data-company-cancel="true" onClick={editor.cancel}>Cancel save</button>}<Link to="/app">Back to dashboard</Link></div>
          <details className="company-local-note"><summary>Local company state</summary><p data-company-id={editor.companyId}>{editor.companyId} · {preview.workspaceId}</p><p>Address Save changes this draft. Save Changes commits the company. Leaving this page discards unsaved edits. Public profiles and shared preview access are independent.</p><Link to="/share/sample">Open shared preview</Link></details>
        </form>}
      </div>
    </div>{editor.saved && <div role="status" className="company-save-notice"><span>✓</span> Your company changes have been saved.<button type="button" aria-label="Dismiss saved message" onClick={editor.dismissSaved}>×</button></div>}<CompanyTools />
  </section>;
}
