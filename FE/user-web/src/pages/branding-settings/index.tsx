import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { FormEvent } from "react";
import { previewReturnPath } from "@/features/preview";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CompanyTools } from "@/features/company-settings/components/company-controls";
import { SettingsNavigation } from "@/features/company-settings/components/settings-navigation";
import { useBrandingEditor } from "@/features/document-branding/hooks/use-branding-editor";
import { BrandFields } from "@/features/document-branding/components/brand-fields";
import { SampleInvoice } from "@/features/document-branding/components/sample-invoice";
import "@/styles/company-settings.css";
import "@/styles/branding-settings.css";
// 기능 : 문서 브랜드 편집·저장과 포털 관리자 진입 문맥의 명시적인 복귀를 조합한다.
export function BrandingSettingsPage() {
  const location = useLocation();
  const editor = useBrandingEditor(); const [readingLogo, setReadingLogo] = useState(false); const [notice, setNotice] = useState<{ key: string; title: string } | null>(null);
  const unavailable = notice?.key === editor.entry.key ? notice : null;
  // 기능 : 실행 문맥 변경으로 안내와 호출 요소가 함께 사라졌을 때 유실된 초점만 현재 본문에 복원한다.
  useEffect(function releasePreviousNotice() {
    if (!notice || notice.key === editor.entry.key) return;
    setNotice(null);
    if (editor.entry.isCurrent() && document.activeElement === document.body) document.getElementById("main-content")?.focus();
  }, [notice, editor.entry]);
  // 기능 : 현재 방문의 미수록 옵션만 안내하고 실제 브랜드 값이나 권한은 변경하지 않는다.
  function showUnavailable(title: string) { if (editor.entry.isCurrent() && editor.canEdit) setNotice({ key: editor.entry.key, title }); }
  // 기능 : 오래된 안내의 닫기가 새 안내를 닫지 못하도록 해당 인스턴스만 제거한다.
  function closeUnavailable() { if (editor.entry.isCurrent()) setNotice(current => current === unavailable ? null : current); }
  // 기능 : 파일 읽기·한글 조합 중 제출을 제외하고 명시적 저장만 실행한다.
  function submit(event: FormEvent) { event.preventDefault(); if (!readingLogo) void editor.save(); }
  // 기능 : 로컬 파일 변경은 회사 저장 없이 브랜드 초안에만 전달한다.
  function editLogo(logo: File | null) { editor.edit({ logo }); }
  return <section className="company-settings branding-settings"><SettingsNavigation />{location.state?.portalOrigin && <Link className="portal-brand-return" to={previewReturnPath(location.state.portalOrigin)} state={{ ...location.state.portalState, portalFocus: "brand" }}>Return to portal settings</Link>}<div className="branding-layout"><section className="branding-panel"><header><div><h2>Brand Settings</h2><p>Look professional and save time with custom branding. Changes only affect newly created documents.</p></div><button className="company-save" type="submit" form="branding-form" disabled={!editor.draft || !editor.canEdit || editor.pending || readingLogo}>{editor.pending ? "Saving…" : "Save Changes"}</button></header>
    {editor.loading ? <p role="status" className="company-read-state">Loading branding…</p> : !editor.draft ? <div role="alert" className="company-read-state"><h3>{editor.readKind === "missing" ? "No company branding" : editor.readKind === "denied" ? "Branding access unavailable" : "Branding could not be loaded"}</h3><p>{editor.error}</p><button type="button" ref={editor.reloadButton} onClick={editor.reload}>Retry branding</button></div> : <form id="branding-form" noValidate aria-describedby={editor.error ? "branding-error" : undefined} onSubmit={submit} onCompositionStart={() => editor.setComposing(true)} onCompositionEnd={() => editor.setComposing(false)} onKeyDown={editor.keyDown}>
      {!editor.canEdit && <p role="status" className="company-readonly">This local member can view branding. Editing is reserved for the owner.</p>}
      <div className="brand-columns"><BrandFields key={editor.entry.key} draft={editor.draft} disabled={!editor.canEdit} onLogo={editLogo} onBusy={setReadingLogo} onStart={editor.startLogo} onHeader={editor.selectHeader} onUnavailable={showUnavailable} /><SampleInvoice draft={editor.draft} /></div>
      {editor.error && <p id="branding-error" ref={editor.errorSummary} tabIndex={-1} role="alert" className="company-error">{editor.error}</p>}<div className="brand-edit-actions"><button type="button" ref={editor.reloadButton} onClick={editor.reload}>Discard changes</button>{editor.pending && <button type="button" data-brand-cancel="true" onClick={editor.cancel}>Cancel save</button>}</div>
    </form>}
    </section></div>{editor.saved && <div role="status" className="company-save-notice"><span>✓</span>Your branding settings have been saved.<button type="button" aria-label="Dismiss saved message" onClick={editor.dismissSaved}>×</button></div>}
    <CompanyTools />{unavailable && <Dialog title={unavailable.title} onClose={closeUnavailable}><p>This option’s result is not available in the recorded preview. Your current settings are unchanged.</p><p>No plan or permission change has been made.</p><Button variant="secondary" onClick={closeUnavailable}>Return to branding</Button></Dialog>}
  </section>;
}
