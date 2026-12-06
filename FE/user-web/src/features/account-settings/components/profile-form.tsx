import { AccountDeletion } from "./account-deletion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useProfileEditor } from "../hooks/use-profile-editor";
import { useNotificationNotice } from "../hooks/use-notification-notice";
import { ProfilePhoto } from "./profile-photo";
const fields = [["firstName", "First name"], ["lastName", "Last name"], ["email", "Email"], ["title", "Title"]] as const;
// 기능 : 개인 입력·사진 대체 문자를 표시하고 독립된 삭제 확인의 취소 시 상위 초안을 유지한다.
export function ProfileForm() {
  const editor = useProfileEditor(); const notificationNotice = useNotificationNotice(editor.entry.isCurrent); const [photoBusy, setPhotoBusy] = useState(false); const location = useLocation();
  const { entry, setPhotoBusy: lockPhoto } = editor;
  const photoBusyRef = useRef(false);
  // 기능 : 사진 오류·읽기를 동기 잠금과 표시 상태에 함께 반영한다.
  const onPhotoBusy = useCallback((busy: boolean) => { if (!entry.isCurrent()) return; photoBusyRef.current = busy; lockPhoto(busy); setPhotoBusy(busy); }, [entry, lockPhoto]);
  const saveButton = useRef<HTMLButtonElement>(null); const heading = useRef<HTMLHeadingElement>(null); const recovery = useRef<HTMLElement | null>(null);
  // 기능 : 현재 폼에서 시작한 조작만 완료 뒤 초점 복귀를 예약한다.
  function rememberFocus() { const node = document.activeElement as HTMLElement; recovery.current = node === document.body || node.id === "main-content" || node === saveButton.current || node.closest("#personal-profile, .company-read-state") ? node : null; }
  const readStatus = useRef<HTMLParagraphElement>(null), readRetry = useRef<HTMLButtonElement>(null);
  // 기능 : 현재 조회 Retry의 초점만 진행 안내·재실패 제어·복구된 저장 버튼으로 이어준다.
  useEffect(function restoreFocus() {
    if (!editor.entry.isCurrent() || editor.pending || !recovery.current) return;
    const previous = recovery.current;
    if (document.activeElement !== document.body && document.activeElement !== previous) { recovery.current = null; return; }
    const next = editor.loading ? readStatus.current : !editor.draft ? readRetry.current : saveButton.current && !saveButton.current.disabled ? saveButton.current : heading.current;
    if (next) { next.focus(); recovery.current = editor.loading ? next : null; }
  }, [editor.pending, editor.loading, editor.draft, editor.entry]);
  // 기능 : 취소는 확정 저장값으로 돌아가고 사진 오류·조합 상태도 폐기한다.
  function cancel() { if (!editor.cancel()) return; notificationNotice.dismiss(); rememberFocus(); if (document.activeElement === document.body || document.activeElement?.closest(".company-edit-actions")) saveButton.current?.focus(); }
  // 기능 : 안내만 닫고 Save가 비활성인 조회·파일 처리 중에는 제목으로 즉시 초점을 복구한다.
  function dismissNotice() { if (!editor.dismissNotice()) return; notificationNotice.dismiss(); if (document.activeElement !== document.body && document.activeElement?.id !== "main-content" && !document.activeElement?.closest(".company-save-notice")) return; (saveButton.current && !saveButton.current.disabled ? saveButton.current : heading.current)?.focus(); }
  // 기능 : 검증 오류는 현재 폼의 첫 필드에만 초점을 주고 이후 외부 이동은 보존한다.
  useEffect(function focusError() { if (!editor.entry.isCurrent() || !Object.keys(editor.errors).length) return; if (document.activeElement === document.body || document.activeElement?.id === "main-content" || document.activeElement === saveButton.current || document.activeElement?.closest("#personal-profile")) document.querySelector<HTMLElement>('#personal-profile [aria-invalid="true"]')?.focus(); }, [editor.errors, editor.entry]);
  return <div onChangeCapture={notificationNotice.dismiss}><div className="company-settings-panel personal-settings-panel"><header><h2 ref={heading} tabIndex={-1}>Profile Settings</h2><button ref={saveButton} form="personal-profile" type="submit" className="company-save" disabled={!editor.draft || editor.pending || photoBusy}>{editor.pending ? (editor.committed ? "Reloading profile…" : "Saving…") : editor.committed ? "Retry profile lookup" : editor.retry ? "Retry Save Changes" : "Save Changes"}</button></header>
    {editor.loading ? <p ref={readStatus} tabIndex={-1} role="status" className="company-read-state">Loading profile…</p> : !editor.draft ? <div className="company-read-state" role="alert"><p>{editor.error}</p><button ref={readRetry} type="button" onClick={() => { if (editor.reload()) rememberFocus(); }}>Retry profile</button></div> : <form id="personal-profile" noValidate onSubmit={event => { event.preventDefault(); notificationNotice.dismiss(); if (!editor.entry.isCurrent() || photoBusyRef.current || editor.composition.blocked()) return; rememberFocus(); void editor.save(); }} onCompositionStart={editor.composition.start} onCompositionEnd={editor.composition.end} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) editor.composition.clear(); }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || editor.composition.blocked())) event.preventDefault(); }}>
      <fieldset disabled={editor.pending || editor.committed} className="personal-profile-fields"><ProfilePhoto key={editor.fileKey} file={editor.draft.photo} initials={(Array.from(editor.draft.firstName)[0] ?? "") + (Array.from(editor.draft.lastName)[0] ?? "")} disabled={editor.pending || editor.committed} isCurrent={editor.canEdit} onChange={photo => { notificationNotice.dismiss(); editor.edit({ photo }); }} onEdit={() => { notificationNotice.dismiss(); editor.editingPhoto(); }} onBusy={onPhotoBusy}/><div>{fields.map(([key, label]) => <label key={key}>{label}<input name={key} aria-invalid={!!editor.errors[key]} aria-describedby={editor.errors[key] ? `profile-${key}-error` : key === "email" ? "profile-email-hint" : undefined} autoComplete="off" type="text" maxLength={key === "email" ? 254 : key === "title" ? 160 : 120} placeholder={key === "title" ? "Operations Director" : undefined} value={editor.draft![key]} onChange={event => editor.edit({ [key]: event.target.value })}/>{editor.errors[key] && <small id={`profile-${key}-error`} className="company-error">{editor.errors[key]}</small>}</label>)}</div></fieldset>
      <p id="profile-email-hint" className="personal-local-hint">Local profile only. Use fictional .test or .invalid email; login credentials stay unchanged. Photos remain in this app’s memory.</p>
      {editor.error && <p role="alert" className="company-error">{editor.error}</p>}{Object.keys(editor.errors).length > 0 && <p role="alert" className="company-error">Check the highlighted profile fields.</p>}
      <div className="company-edit-actions"><button type="button" onClick={cancel}>{editor.pending ? "Cancel save" : "Discard changes"}</button><Link onClick={event => { if (!editor.entry.isCurrent()) event.preventDefault(); }} to={{ pathname: "/app", search: location.search, hash: location.hash }} state={location.state}>Back to dashboard</Link></div>
      <details className="company-local-note"><summary>Local profile state</summary><p data-profile-id={editor.saved?.id} data-profile-revision={editor.saved?.revision} data-photo-id={editor.saved?.photoId ?? ""}>{editor.saved?.id} · revision {editor.saved?.revision} · {editor.saved?.photoId ?? "No saved photo"}</p><p>Owned by this user across workspaces. Unsaved edits end when leaving. Reload, new tabs and Reset start fresh. Company assets and document snapshots are independent.</p></details>
      <details className="personal-password-boundary"><summary>UPDATE PASSWORD</summary><p>Password changes and verification are outside this local profile preview.</p></details>
    </form>}
  </div><AccountDeletion entry={entry} canConfirm={() => editor.canEdit() && !photoBusyRef.current} disabled={!editor.draft || editor.loading || editor.pending || editor.committed || photoBusy}/>
  {(editor.notice || notificationNotice.notice) && <div className="company-save-notice" role="status"><span>✓</span>Your account has been updated successfully.<button type="button" aria-label="Dismiss account update" onClick={dismissNotice}>×</button></div>}
  </div>;
}
