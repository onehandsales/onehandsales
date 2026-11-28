import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useFormEditor } from "../hooks/use-form-editor";
import { questionTypes } from "../model/form-editing";
import type { WorkspaceForm } from "../model/form-types";
import { FormDocument } from "./form-document";
import { FormQuestionEditor } from "./form-question-editor";
import { useFormSettings } from "../hooks/use-form-settings";
import { useFormAppearance } from "../hooks/use-form-appearance";
import { FormSettingsPanel } from "./form-settings-panel";
import { FormPublish } from "./form-publish";
import { FormShareButton } from "./form-share";
import { FormLogo } from "./form-logo";

// 기능 : 편집 훅의 초안을 화면에 조합하고 명시적 취소에서 질문 입력의 임시 상태도 초기화한다.
export function FormEditor({ row, scope, editable }: { row: WorkspaceForm; scope: PreviewScope; editable: boolean }) {
  const editor = useFormEditor(row, scope); const location = useLocation(); const [preview, setPreview] = useState(false); const [panel, setPanel] = useState(true);
  const settings = useFormSettings(row, scope); const appearance = useFormAppearance(settings.draft); const [tab, setTab] = useState<"content" | "settings">("content"); const busy = editor.pending || settings.pending;
  const responseParams = new URLSearchParams(location.search); responseParams.set("formView", "responses");
  return <div data-form-id={row.id}>
    <header className="form-editor-toolbar"><Link to={{ pathname: "/app/forms", search: location.search, hash: location.hash }} state={location.state}>‹ Forms</Link><strong>Create</strong><Link to={{ pathname: location.pathname, search: responseParams.toString(), hash: location.hash }} state={location.state}>Responses</Link><span className="form-toolbar-spacer" /><button type="button" onClick={() => setPreview(true)}>◉ Preview</button><button type="button" onClick={tab === "content" ? editor.cancel : settings.cancel} disabled={tab === "content" ? !editor.dirty && !editor.pending : !settings.dirty && !settings.pending}>{tab === "content" ? "Cancel edits" : "Cancel settings"}</button><button className="form-primary" type="submit" form={tab === "content" ? "form-content-editor" : "form-settings-editor"} disabled={!editable || busy || (tab === "content" ? !editor.dirty : !settings.dirty)}>{busy ? "Saving…" : tab === "content" ? "Save form" : "Save settings"}</button><FormShareButton form={row} scope={scope} disabled={!editable || busy} /><FormPublish form={row} scope={scope} disabled={!editable || busy || editor.dirty || settings.dirty} /></header>
    <div className="form-save-status" role="status">{editor.dirty || settings.dirty ? "Unsaved changes" : settings.message || editor.message || "Saved draft"}</div><div className="form-publication-status" role="status">{row.published ? `Published version ${row.published.version}${row.published.sourceRevision !== row.revision || row.published.sourceSettingsRevision !== row.settingsRevision ? " · Saved changes are not published" : ""}` : "Not published"}</div>
    {(editor.error || settings.error) && <div role="alert" className="form-error">Please fix the errors below. <span>{editor.error || settings.error}</span></div>}
    <div className={`form-editor-layout${panel ? "" : " form-panel-closed"}`}>
      {tab === "settings" ? <FormDocument content={editor.draft} settings={settings.draft} editor /> : <form id="form-content-editor" className="form-document-background form-styled-document" style={appearance} onSubmit={event => { event.preventDefault(); if (editable) void editor.save(); }} onCompositionStart={() => { editor.composing.current = true; }} onCompositionEnd={() => { editor.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || editor.composing.current)) event.preventDefault(); }}>
        <fieldset className="form-document form-edit-canvas" disabled={!editable || busy}>
          <FormLogo settings={settings.draft} placeholder />
          <input id="form-title" className="form-title-input" aria-label="Form title" value={editor.draft.title} onChange={event => editor.change({ ...editor.draft, title: event.target.value })} />
          <textarea className="form-description-input" aria-label="Form description" placeholder="Form description" value={editor.draft.description} onChange={event => editor.change({ ...editor.draft, description: event.target.value })} />
          <div className="form-contact-fields"><label>First Name ⓘ<input placeholder="Jane" readOnly /></label><label>Last Name<input placeholder="Smith" readOnly /></label><label>Email<input placeholder="hello@example.com" readOnly /></label></div>
          {editor.draft.questions.map((question, index) => <FormQuestionEditor key={`${question.id}:${editor.resetKey}`} question={question} first={index === 0} last={index === editor.draft.questions.length - 1} onChange={editor.update} onMove={direction => editor.move(question.id, direction)} onDelete={() => editor.remove(question.id)} />)}
          {settings.draft.captcha && <p className="form-captcha-preview">☐ CAPTCHA · local mock check</p>}<button className="form-primary form-preview-submit" type="button" disabled title="Preview only; no response is submitted.">Submit</button>
        </fieldset>
      </form>}
      <aside className="form-content-panel"><button className="form-panel-toggle" type="button" aria-expanded={panel} aria-controls="form-content-elements" aria-label={panel ? "Collapse content panel" : "Expand content panel"} onClick={() => setPanel(!panel)}>{panel ? "→" : "←"}</button>{panel && <div id="form-content-elements"><div className="form-editor-tabs" role="tablist" aria-label="Form editor panel" onKeyDown={event => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) { event.preventDefault(); const next = event.key === "Home" ? "content" : event.key === "End" ? "settings" : tab === "content" ? "settings" : "content"; setTab(next); document.getElementById(`form-tab-${next}`)?.focus(); } }}>{(["content", "settings"] as const).map(value => <button id={`form-tab-${value}`} type="button" role="tab" key={value} aria-selected={tab === value} aria-controls={`form-panel-${value}`} tabIndex={tab === value ? 0 : -1} disabled={busy} onClick={() => setTab(value)}>{value === "content" ? "Content" : "Settings"}</button>)}</div>{tab === "content" ? <div id="form-panel-content" role="tabpanel" aria-labelledby="form-tab-content"><p>Click an element to add it to your form:</p><div className="form-element-buttons">{questionTypes.map(value => <button key={value.type} type="button" disabled={!editable || busy} onClick={() => editor.add(value.type)}><span aria-hidden="true">{value.icon}</span>{value.label}</button>)}</div></div> : <form id="form-settings-editor" role="tabpanel" aria-labelledby="form-tab-settings" onSubmit={event => { event.preventDefault(); if (editable) void settings.save(); }} onCompositionStart={() => { settings.composing.current = true; }} onCompositionEnd={() => { settings.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || settings.composing.current)) event.preventDefault(); }}><fieldset id="form-panel-settings" disabled={!editable || busy}><FormSettingsPanel key={settings.resetKey} value={settings.draft} onChange={settings.change} /></fieldset></form>}</div>}</aside>
    </div>
    {preview && <Dialog onClose={() => setPreview(false)} title="Form preview" className="form-preview-dialog"><FormDocument content={editor.draft} settings={settings.draft} editor /><p className="form-sample-note">Preview of the current draft. Submit does not save an answer.</p></Dialog>}
  </div>;
}
