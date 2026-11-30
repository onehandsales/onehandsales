import { AccountDeletion } from "./account-deletion";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useProfileEditor } from "../hooks/use-profile-editor";
import { useNotificationNotice } from "../hooks/use-notification-notice";
import { ProfilePhoto } from "./profile-photo";
const fields = [["firstName", "First name"], ["lastName", "Last name"], ["email", "Email"], ["title", "Title"]] as const;
// 기능 : 개인 저장과 독립된 삭제 확인을 조립하고 모달 취소 시 상위 초안을 유지한다.
export function ProfileForm() {
  const notificationNotice = useNotificationNotice(); const editor = useProfileEditor(); const [photoBusy, setPhotoBusy] = useState(false); const location = useLocation();
  const saveButton = useRef<HTMLButtonElement>(null); const heading = useRef<HTMLHeadingElement>(null); const recovery = useRef<HTMLElement | null>(null);
  // 기능 : 사라진 재시도·취소 컨트롤의 초점만 복구하고 사용자가 이동한 초점은 보존한다.
  useEffect(function restoreFocus() { if (!editor.pending && !editor.loading && recovery.current) { const previous = recovery.current; recovery.current = null; if (document.activeElement === document.body || document.activeElement === previous) (editor.draft ? saveButton.current : heading.current)?.focus(); } }, [editor.pending, editor.loading, editor.draft]);
  // 기능 : 취소는 확정 저장값으로 돌아가고 사진 오류·조합 상태도 폐기한다.
  function cancel() { notificationNotice.dismiss(); recovery.current = document.activeElement as HTMLElement; editor.composing.current = false; editor.cancel(); saveButton.current?.focus(); }
  // 기능 : 안내만 닫고 Save가 비활성인 조회·파일 처리 중에는 제목으로 즉시 초점을 복구한다.
  function dismissNotice() { editor.setNotice(false); notificationNotice.dismiss(); (saveButton.current && !saveButton.current.disabled ? saveButton.current : heading.current)?.focus(); }
  return <div onChangeCapture={notificationNotice.dismiss}><div className="company-settings-panel personal-settings-panel"><header><h2 ref={heading} tabIndex={-1}>Profile Settings</h2><button ref={saveButton} form="personal-profile" type="submit" className="company-save" disabled={!editor.draft || editor.pending || photoBusy}>{editor.pending ? "Saving…" : editor.retry ? "Retry Save Changes" : "Save Changes"}</button></header>
    {editor.loading ? <p role="status" className="company-read-state">Loading profile…</p> : !editor.draft ? <div className="company-read-state" role="alert"><p>{editor.error}</p><button type="button" onClick={() => { recovery.current = document.activeElement as HTMLElement; editor.reload(); }}>Retry profile</button></div> : <form id="personal-profile" noValidate onSubmit={event => { event.preventDefault(); notificationNotice.dismiss(); if (photoBusy || editor.composing.current) return; recovery.current = document.activeElement as HTMLElement; void editor.save(); }} onCompositionStart={() => { editor.composing.current = true; }} onCompositionEnd={() => { editor.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || editor.composing.current)) event.preventDefault(); }}>
      <fieldset disabled={editor.pending} className="personal-profile-fields"><ProfilePhoto key={editor.fileKey} file={editor.draft.photo} initials={(editor.draft.firstName[0] ?? "") + (editor.draft.lastName[0] ?? "")} disabled={editor.pending} onChange={photo => { notificationNotice.dismiss(); editor.edit({ photo }); }} onEdit={() => { notificationNotice.dismiss(); editor.editingPhoto(); }} onBusy={setPhotoBusy}/><div>{fields.map(([key, label]) => <label key={key}>{label}<input name={key} aria-invalid={!!editor.errors[key]} aria-describedby={editor.errors[key] ? `profile-${key}-error` : key === "email" ? "profile-email-hint" : undefined} autoComplete="off" type="text" maxLength={key === "email" ? 254 : key === "title" ? 160 : 120} placeholder={key === "title" ? "Operations Director" : undefined} value={editor.draft![key]} onChange={event => editor.edit({ [key]: event.target.value })}/>{editor.errors[key] && <small id={`profile-${key}-error`} className="company-error">{editor.errors[key]}</small>}</label>)}</div></fieldset>
      <p id="profile-email-hint" className="personal-local-hint">Local profile only. Use fictional .test or .invalid email; login credentials stay unchanged. Photos remain in this app’s memory.</p>
      {editor.error && <p role="alert" className="company-error">{editor.error}</p>}{Object.keys(editor.errors).length > 0 && <p role="alert" className="company-error">Check the highlighted profile fields.</p>}
      <div className="company-edit-actions"><button type="button" onClick={cancel}>{editor.pending ? "Cancel save" : "Discard changes"}</button><Link to={{ pathname: "/app", search: location.search, hash: location.hash }} state={location.state}>Back to dashboard</Link></div>
      <details className="company-local-note"><summary>Local profile state</summary><p data-profile-id={editor.saved?.id} data-profile-revision={editor.saved?.revision} data-photo-id={editor.saved?.photoId ?? ""}>{editor.saved?.id} · revision {editor.saved?.revision} · {editor.saved?.photoId ?? "No saved photo"}</p><p>Owned by this user across workspaces. Unsaved edits end when leaving. Reload, new tabs and Reset start fresh. Company assets and document snapshots are independent.</p></details>
      <details className="personal-password-boundary"><summary>UPDATE PASSWORD</summary><p>Password changes and verification are outside this local profile preview.</p></details>
    </form>}
  </div><AccountDeletion disabled={!editor.draft || editor.loading || editor.pending || photoBusy}/>
  {(editor.notice || notificationNotice.notice) && <div className="company-save-notice" role="status"><span>✓</span>Your account has been updated successfully.<button type="button" aria-label="Dismiss account update" onClick={dismissNotice}>×</button></div>}
  </div>;
}
