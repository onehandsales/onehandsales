import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AccountNavigation, SettingsNavigation } from "@/features/company-settings";
import { AddressEditor } from "@/features/company-settings/components/address-editor";
import { LogoPicker } from "@/features/company-settings/components/logo-picker";
import { useCompanyEditor } from "@/features/company-settings/hooks/use-company-editor";
import { companyCountryCopy, companyErrorCopy } from "@/features/company-settings/model/settings-copy";
import { companyCountries, companyProfileSlugError } from "@/features/company-settings/model/settings-types";
import { useLocale } from "@/lib/i18n/use-locale";
import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/company-settings.css";
import "@/styles/workspace-settings.css";

// 기능 : 회사 기본 정보와 공개 상태를 구분해 편집하고 저장된 공개 화면과 왕복한다.
export function CompanySettingsPage() {
  const { t } = useLocale();
  const location = useLocation();
  const editor = useCompanyEditor();
  const { state: preview } = usePreviewEnvironment();
  const [addressOpen, setAddressOpen] = useState(false);
  const [readingLogo, setReadingLogo] = useState(false);
  const draft = editor.draft;
  const invalidSlug = !!draft && !!editor.error &&
    (editor.error === companyProfileSlugError ||
      editor.error === "This profile URL is already used. Choose another URL.");
  const error = companyErrorCopy(editor.error, { key: draft ? "company.errGenericWrite" : "company.errGenericRead" }, t);

  return (
    <section className="company-settings workspace-settings">
      <SettingsNavigation />
      <div className="company-settings-layout">
        <AccountNavigation />
        <div className="company-settings-panel">
          <header>
            <div><h2>{t({ key: "company.companyHeading" })}</h2><p>{t({ key: "company.companyIntro" })}</p></div>
            <Button className="company-save" form="company-settings-form" type="submit" pending={editor.pending}
              pendingLabel={{ key: "company.saving" }} disabled={!draft || !editor.canEdit || readingLogo || addressOpen}>
              {t({ key: "company.saveChanges" })}
            </Button>
          </header>
          {editor.loading ? <p className="company-read-state" role="status">{t({ key: "company.companyLoading" })}</p> :
            !draft ? <div className="company-read-state" role="alert">
              <h3>{t({ key: editor.readKind === "missing" ? "company.companyMissing" : editor.readKind === "denied" ? "company.companyDenied" : "company.companyLoadFailed" })}</h3>
              <p>{error}</p>
              <Button variant="secondary" ref={editor.reloadButton} onClick={editor.reload}>{t({ key: "company.retryCompany" })}</Button>
            </div> :
            <form ref={editor.form} aria-describedby={editor.error ? "company-save-error" : undefined}
              data-company-id={editor.companyId} id="company-settings-form" noValidate
              onSubmit={event => editor.submit(event, addressOpen || readingLogo)}
              onCompositionStart={() => editor.setComposing(true)} onCompositionEnd={() => editor.setComposing(false)}
              onKeyDown={editor.keyDown}>
              {!editor.canEdit && <p role="status" className="company-readonly">{t({ key: "company.companyReadonly" })}</p>}
              <fieldset disabled={!editor.canEdit || editor.pending}>
                <section className="workspace-settings-section" aria-labelledby="company-identity">
                  <h3 id="company-identity">{t({ key: "company.companyIdentity" })}</h3>
                  <div className="company-settings-row">
                    <label>{t({ key: "company.companyName" })}
                      <input aria-label={t({ key: "company.companyName" })} aria-describedby="company-name-hint" value={draft.name} maxLength={120}
                        onChange={event => editor.edit({ name: event.target.value })} />
                      <small id="company-name-hint">{t({ key: "company.companyNameHint" })}</small>
                    </label>
                    <label>{t({ key: "company.companyContact" })}
                      <select value={draft.contactId} disabled><option value={draft.contactId}>{preview.session?.name}</option></select>
                    </label>
                  </div>
                  <div className="company-settings-row address-row">
                    <label>{t({ key: "company.country" })}
                      <select value={draft.country} onChange={event => editor.edit({ country: event.target.value })}>
                        {companyCountries.map(value => <option key={value} value={value}>{companyCountryCopy(value, t)}</option>)}
                      </select>
                    </label>
                    <div>
                      <p className="company-field-title">{t({ key: "company.companyAddress" })}</p>
                      <p className="company-field-hint">{t({ key: "company.companyAddressHint" })}</p>
                      <AddressEditor key={editor.entry.key} fullCountry value={draft} disabled={!editor.canEdit || editor.pending}
                        onSave={editor.edit} onEditing={setAddressOpen} />
                    </div>
                  </div>
                  <div className="company-settings-logo">
                    <LogoPicker key={editor.entry.key} file={draft.logo} disabled={!editor.canEdit || editor.pending}
                      onChange={logo => editor.edit({ logo })} onBusy={setReadingLogo} />
                    <p>{t({ key: "company.currency" })} <strong>{draft.currency}</strong> · {t({ key: "company.currencyPolicy" })}</p>
                  </div>
                </section>
                <section className="workspace-settings-section" aria-labelledby="public-profile-label">
                  <h3 id="public-profile-label">{t({ key: "company.publicProfile" })}</h3>
                  <p className="workspace-settings-description">{t({ key: "company.profileDisclosure" })}</p>
                  <div className="company-settings-row profile-row">
                    <div>
                      <p className="profile-saved-state">{t({ key: editor.savedProfile.enabled ? "company.profileSavedVisible" : "company.profileSavedHidden" })}</p>
                      <div role="group" aria-labelledby="public-profile-label" className="company-profile-toggle">
                        <button type="button" aria-pressed={draft.publicProfile} onClick={() => editor.edit({ publicProfile: true })}>{t({ key: "company.profileVisible" })}</button>
                        <button type="button" aria-pressed={!draft.publicProfile} onClick={() => editor.edit({ publicProfile: false })}>{t({ key: "company.profileHidden" })}</button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="company-profile-slug">{t({ key: "company.profileUrl" })}</label>
                      <div className="company-profile-url">
                        <span aria-hidden="true">/u/</span>
                        <input id="company-profile-slug" aria-label={t({ key: "company.profileSlug" })} aria-invalid={invalidSlug || undefined}
                          aria-describedby={invalidSlug ? "profile-slug-hint company-save-error" : "profile-slug-hint"}
                          value={draft.slug} maxLength={60} spellCheck={false} autoCapitalize="none"
                          onChange={event => editor.edit({ slug: event.target.value })} />
                      </div>
                      <p id="profile-slug-hint" className="company-profile-notice">{t({ key: "company.profileSlugHint" })}</p>
                      <Link className="profile-saved-link" to={"/u/" + encodeURIComponent(editor.savedProfile.slug)}
                        state={{ companySettingsReturn: { pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>
                        {t({ key: "company.viewProfile" })}
                      </Link>
                    </div>
                  </div>
                </section>
              </fieldset>
              {editor.error && <p ref={editor.errorSummary} id="company-save-error" tabIndex={-1} role="alert" className="company-error">{error}</p>}
              <div className="company-edit-actions">
                {editor.canEdit && <Button variant="secondary" ref={editor.reloadButton} onClick={editor.reload}>{t({ key: "company.discard" })}</Button>}
                {editor.pending && <Button variant="quiet" data-company-cancel="true" onClick={editor.cancel}>{t({ key: "company.cancelSave" })}</Button>}
                <Link to="/app">{t({ key: "company.dashboard" })}</Link>
              </div>
            </form>}
        </div>
      </div>
      {editor.saved && <div role="status" className="company-save-notice">
        <span aria-hidden="true">✓</span>{t({ key: "company.companySaved" })}
        <button type="button" aria-label={t({ key: "company.dismiss" })} onClick={editor.dismissSaved}>×</button>
      </div>}
    </section>
  );
}
