import { FormReturn } from "./form-return";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useRef,useState,type MouseEvent } from "react";
import { Link,useLocation } from "react-router-dom";
import { useFormAppearance } from "../hooks/use-form-appearance";
import { useFormEditor } from "../hooks/use-form-editor";
import { useFormSettings } from "../hooks/use-form-settings";
import { questionTypes } from "../model/form-editing";
import type { WorkspaceForm } from "../model/form-types";
import { FormDocument } from "./form-document";
import { FormLogo } from "./form-logo";
import { FormPublish } from "./form-publish";
import { FormQuestionEditor } from "./form-question-editor";
import { FormSettingsPanel } from "./form-settings-panel";
import { FormShareButton } from "./form-share";

// 기능 : 편집 훅의 초안을 화면에 조합하고 명시적 취소에서 질문 입력의 임시 상태도 초기화한다.
export function FormEditor({ row, scope, editable, canWrite, canRead }: { row: WorkspaceForm; scope: PreviewScope; editable: boolean; canWrite: () => boolean; canRead: () => boolean }) {
  const editor = useFormEditor(row, scope, canWrite); const location = useLocation(); const [preview, setPreview] = useState<object | null>(null); const previewRef = useRef<object | null>(null); const [panel, setPanel] = useState(true);
  const settings = useFormSettings(row, scope, canWrite); const appearance = useFormAppearance(settings.draft); const [tab, setTab] = useState<"content" | "settings">("content"); const busy = editor.pending || settings.pending;
  // 기능 : 미리보기의 열기·닫기는 현재 조회와 개별 열림 수명에만 속한다.
  function openPreview() { if (!editor.isCurrent() || !canRead() || previewRef.current || busy) return; const token = {}; previewRef.current = token; setPreview(token); }
  // 기능 : 이전 닫기가 재열린 미리보기나 외부 초점을 바꾸지 못한다.
  function closePreview() { if (!editor.isCurrent() || !preview || previewRef.current !== preview) return; previewRef.current = null; setPreview(null); }
  // 기능 : 현재 조회만 상세·목록 이동에 사용하고 이전 링크는 차단한다.
  function guardLink(event: MouseEvent<HTMLAnchorElement>) { if (!editor.isCurrent() || !canRead()) event.preventDefault(); }
  const responseParams = new URLSearchParams(location.search); responseParams.set("formView", "responses");
  return <div data-form-id={row.id} data-form-editor onCompositionStart={() => { editor.composition.start(); settings.composition.start(); }} onCompositionEnd={() => { editor.composition.end(); settings.composition.end(); }} onKeyDownCapture={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || editor.composition.blocked() || settings.composition.blocked())) { editor.composition.confirm(); settings.composition.confirm(); event.preventDefault(); } }}>
    <header className="form-editor-toolbar"><FormReturn formId={row.id} search={location.search} guard={guardLink} /><strong>Create</strong><Link onClick={guardLink} to={{ pathname: location.pathname, search: responseParams.toString(), hash: location.hash }} state={location.state}>Responses</Link><span className="form-toolbar-spacer" /><button type="button" disabled={busy || !canRead()} onClick={openPreview}>◉ Preview</button><button type="button" onClick={tab === "content" ? editor.cancel : settings.cancel} disabled={tab === "content" ? !editor.dirty && !editor.pending : !settings.dirty && !settings.pending}>{tab === "content" ? "Cancel edits" : "Cancel settings"}</button><button className="form-primary" type="submit" form={tab === "content" ? "form-content-editor" : "form-settings-editor"} disabled={!editable || busy || (tab === "content" ? !editor.dirty : !settings.dirty)}>{busy ? "Saving…" : tab === "content" ? "Save form" : "Save settings"}</button><FormShareButton canRead={canRead} form={row} scope={scope} disabled={busy} /><FormPublish canRead={canRead} canPublish={() => canWrite() && editor.canChange() && settings.canChange() && !editor.isDirty() && !settings.isDirty()} form={row} scope={scope} disabled={!editable || busy || editor.dirty || settings.dirty} /></header>
    <div id="form-content-status" tabIndex={-1} className="form-save-status" role="status" aria-describedby={editor.error ? "form-content-error" : undefined}>{editor.dirty || settings.dirty ? "Unsaved changes" : settings.message || editor.message || "Saved draft"}</div><div className="form-publication-status" role="status">{row.published ? `Published version ${row.published.version}${row.published.sourceRevision !== row.revision || row.published.sourceSettingsRevision !== row.settingsRevision ? " · Saved changes are not published" : ""}` : "Not published"}</div>
    <div id="form-content-error" role={editor.error || settings.error ? "alert" : undefined} className={editor.error || settings.error ? "form-error" : undefined}>{(editor.error || settings.error) && <>Please fix the errors below. {editor.error || settings.error}</>}</div>
    {settings.lookup && <button type="button" onClick={settings.verifySaved}>Retry saved settings lookup</button>}{editor.lookup && <button type="button" onClick={editor.verifySaved}>Retry saved content lookup</button>}
    <div className={`form-editor-layout${panel ? "" : " form-panel-closed"}`}>
      {tab === "settings" ? <FormDocument content={editor.draft} settings={settings.draft} editor /> : <form id="form-content-editor" className="form-document-background form-styled-document" style={appearance} onSubmit={event => { event.preventDefault(); if (editable) void editor.save(); }} aria-describedby="form-content-status">
        <fieldset className="form-document form-edit-canvas" disabled={!editable || busy}>
          <FormLogo settings={settings.draft} placeholder />
          <input id="form-title" className="form-title-input" aria-label="Form title" aria-describedby={editor.error ? "form-content-error" : undefined} value={editor.draft.title} onChange={event => editor.change({ title: event.target.value })} />
          <textarea id="form-description" aria-describedby={editor.error ? "form-content-error" : undefined} className="form-description-input" aria-label="Form description" placeholder="Form description" value={editor.draft.description} onChange={event => editor.change({ description: event.target.value })} />
          <div className="form-contact-fields"><label>First Name ⓘ<input placeholder="Jane" readOnly /></label><label>Last Name<input placeholder="Smith" readOnly /></label><label>Email<input placeholder="hello@example.com" readOnly /></label></div>
          {editor.draft.questions.map((question, index) => <FormQuestionEditor key={`${question.id}:${editor.resetKey}`} question={question} first={index === 0} last={index === editor.draft.questions.length - 1} isCurrent={editor.canChange} onChange={patch => editor.update(question.id, patch)} onMove={direction => editor.move(question.id, direction)} onDelete={() => editor.remove(question.id)} />)}
          {settings.draft.captcha && <p className="form-captcha-preview">☐ CAPTCHA</p>}<button className="form-primary form-preview-submit" type="button" disabled title="Preview only; no response is submitted.">Submit</button>
        </fieldset>
      </form>}
      <aside className="form-content-panel"><button className="form-panel-toggle" type="button" aria-expanded={panel} aria-controls="form-content-elements" aria-label={panel ? "Collapse content panel" : "Expand content panel"} onClick={() => { if (editor.isCurrent() && canRead() && !busy) setPanel(value => !value); }}>{panel ? "→" : "←"}</button>{panel && <div id="form-content-elements"><div className="form-editor-tabs" role="tablist" aria-label="Form editor panel" onKeyDown={event => { if (editor.isCurrent() && canRead() && !busy && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) { event.preventDefault(); const next = event.key === "Home" ? "content" : event.key === "End" ? "settings" : tab === "content" ? "settings" : "content"; setTab(next); document.getElementById(`form-tab-${next}`)?.focus(); } }}>{(["content", "settings"] as const).map(value => <button id={`form-tab-${value}`} type="button" role="tab" key={value} aria-selected={tab === value} aria-controls={`form-panel-${value}`} tabIndex={tab === value ? 0 : -1} disabled={busy} onClick={() => { if (editor.isCurrent() && canRead() && !busy) setTab(value); }}>{value === "content" ? "Content" : "Settings"}</button>)}</div>{tab === "content" ? <div id="form-panel-content" role="tabpanel" aria-labelledby="form-tab-content"><p>Click an element to add it to your form:</p><div className="form-element-buttons">{questionTypes.map(value => <button key={value.type} type="button" disabled={!editable || busy} onClick={() => editor.add(value.type)}><span aria-hidden="true">{value.icon}</span>{value.label}</button>)}</div></div> : <form id="form-settings-editor" role="tabpanel" aria-labelledby="form-tab-settings" onSubmit={event => { event.preventDefault(); if (editable) void settings.save(); }} aria-describedby="form-content-error"><fieldset id="form-panel-settings" disabled={!editable || busy}><FormSettingsPanel key={settings.resetKey} value={settings.draft} onChange={settings.change} isCurrent={settings.canChange} onColorIssue={settings.colorIssue} /></fieldset></form>}</div>}</aside>
    </div>
    {preview && <Dialog canRestoreFocus={() => editor.isCurrent() && !previewRef.current} onClose={closePreview} title="Form preview" className="form-preview-dialog"><FormDocument content={editor.draft} settings={settings.draft} editor /><p className="form-sample-note">Preview of the current draft. Submit does not save an answer.</p></Dialog>}
  </div>;
}
