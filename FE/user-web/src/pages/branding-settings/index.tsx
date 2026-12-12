import { companyErrorCopy } from "@/features/company-settings/model/settings-copy";
import type { BrandOptionMessage } from "@/features/document-branding/model/branding-types";
import "@/styles/workspace-settings.css";
import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SettingsNavigation } from "@/features/company-settings/components/settings-navigation";
import { BrandFields } from "@/features/document-branding/components/brand-fields";
import { SampleInvoice } from "@/features/document-branding/components/sample-invoice";
import { useBrandingEditor } from "@/features/document-branding/hooks/use-branding-editor";
import { previewReturnPath } from "@/features/preview";
import "@/styles/branding-settings.css";
import "@/styles/company-settings.css";
import type { FormEvent } from "react";
import { useEffect,useState } from "react";
import { Link,useLocation } from "react-router-dom";
// 기능 : 문서 브랜드 편집·저장과 포털 관리자 진입 문맥의 명시적인 복귀를 조합한다.
export function BrandingSettingsPage() {
  const { t } = useLocale();
  const location = useLocation();
  const editor = useBrandingEditor(); const [readingLogo, setReadingLogo] = useState(false); const [notice, setNotice] = useState<{ key: string; title: BrandOptionMessage } | null>(null);
  const unavailable = notice?.key === editor.entry.key ? notice : null;
  // 기능 : 실행 문맥 변경으로 안내와 호출 요소가 함께 사라졌을 때 유실된 초점만 현재 본문에 복원한다.
  useEffect(function releasePreviousNotice() {
    if (!notice || notice.key === editor.entry.key) return;
    setNotice(null);
    if (editor.entry.isCurrent() && document.activeElement === document.body) document.getElementById("main-content")?.focus();
  }, [notice, editor.entry]);
  // 기능 : 현재 방문의 미수록 옵션만 안내하고 실제 브랜드 값이나 권한은 변경하지 않는다.
  function showUnavailable(title: BrandOptionMessage) { if (editor.entry.isCurrent() && editor.canEdit) setNotice({ key: editor.entry.key, title }); }
  // 기능 : 오래된 안내의 닫기가 새 안내를 닫지 못하도록 해당 인스턴스만 제거한다.
  function closeUnavailable() { if (editor.entry.isCurrent()) setNotice(current => current === unavailable ? null : current); }
  // 기능 : 파일 읽기·한글 조합 중 제출을 제외하고 명시적 저장만 실행한다.
  function submit(event: FormEvent) { event.preventDefault(); if (!readingLogo) void editor.save(); }
  // 기능 : 로컬 파일 변경은 회사 저장 없이 브랜드 초안에만 전달한다.
  function editLogo(logo: File | null) { editor.edit({ logo }); }
  return <section className="company-settings branding-settings workspace-settings"><SettingsNavigation />{location.state?.portalOrigin && <Link className="portal-brand-return" to={previewReturnPath(location.state.portalOrigin)} state={{ ...location.state.portalState, portalFocus: "brand" }}>{t({ key: "company.portalReturn" })}</Link>}<div className="branding-layout"><section className="branding-panel"><header><div><h2>{t({ key: "company.brandingHeading" })}</h2><p>{t({ key: "company.brandingIntro" })}</p></div><Button className="company-save" type="submit" form="branding-form" pending={editor.pending} pendingLabel={{ key: "company.saving" }} disabled={!editor.draft || !editor.canEdit || readingLogo}>{t({ key: "company.saveChanges" })}</Button></header>
    {editor.loading ? <p role="status" className="company-read-state">{t({ key: "company.brandingLoading" })}</p> : !editor.draft ? <div role="alert" className="company-read-state"><h3>{editor.readKind === "missing" ? t({ key: "company.brandingMissing" }) : editor.readKind === "denied" ? t({ key: "company.brandingDenied" }) : t({ key: "company.brandingLoadFailed" })}</h3><p>{companyErrorCopy(editor.error, { key: editor.draft ? "company.errBrandWrite" : "company.errBrandRead" }, t)}</p><button type="button" ref={editor.reloadButton} onClick={editor.reload}>{t({ key: "company.retryBranding" })}</button></div> : <form id="branding-form" noValidate aria-describedby={editor.error ? "branding-error" : undefined} onSubmit={submit} onCompositionStart={() => editor.setComposing(true)} onCompositionEnd={() => editor.setComposing(false)} onKeyDown={editor.keyDown}>
      {!editor.canEdit && <p role="status" className="company-readonly">{t({ key: "company.brandingReadonly" })}</p>}
      <div className="brand-columns"><BrandFields key={editor.entry.key} draft={editor.draft} disabled={!editor.canEdit} onLogo={editLogo} onBusy={setReadingLogo} onStart={editor.startLogo} onHeader={editor.selectHeader} onUnavailable={showUnavailable} /><SampleInvoice draft={editor.draft} /></div>
      {editor.error && <p id="branding-error" ref={editor.errorSummary} tabIndex={-1} role="alert" className="company-error">{companyErrorCopy(editor.error, { key: editor.draft ? "company.errBrandWrite" : "company.errBrandRead" }, t)}</p>}<div className="brand-edit-actions"><button type="button" ref={editor.reloadButton} onClick={editor.reload}>{t({ key: "company.discard" })}</button>{editor.pending && <button type="button" data-brand-cancel="true" onClick={editor.cancel}>{t({ key: "company.cancelSave" })}</button>}</div>
    </form>}
    </section></div>{editor.saved && <div role="status" className="company-save-notice"><span>✓</span>{t({ key: "company.brandingSaved" })}<button type="button" aria-label={t({ key: "company.dismiss" })} onClick={editor.dismissSaved}>×</button></div>}
    {unavailable && <Dialog title={t({ key: unavailable.title })} onClose={closeUnavailable}><p>{t({ key: "company.unavailableHint" })}</p><p>{t({ key: "company.unavailablePlan" })}</p><Button variant="secondary" onClick={closeUnavailable}>{t({ key: "company.returnBrand" })}</Button></Dialog>}
  </section>;
}
