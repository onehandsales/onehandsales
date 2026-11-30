import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { notificationLabels, type NotificationKey } from "../model/notification-types";
import { useNotificationEditor } from "../hooks/use-notification-editor";
import { DesktopNotifications } from "./desktop-notifications";
// 기능 : 다섯 알림 선호·타이머 입력과 명시적 저장/취소를 원본 배치로 제공한다.
export function NotificationForm() {
  const editor = useNotificationEditor(), location = useLocation(), navigate = useNavigate(); const save = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null), recovery = useRef<HTMLElement | null>(null);
  // 기능 : 사라진 재시도 버튼의 초점만 복구하며 이동한 사용자 초점은 보존한다.
  useEffect(function restoreFocus() { if (!editor.pending && !editor.loading && recovery.current) { const previous = recovery.current; recovery.current = null; if (document.activeElement === document.body || document.activeElement === previous) (editor.draft ? save.current : heading.current)?.focus(); } }, [editor.pending, editor.loading, editor.draft]);
  // 기능 : 저장과 같은 ID 재조회 성공 후에만 프로필 화면으로 이동한다.
  async function submit() { recovery.current = document.activeElement as HTMLElement; const token = await editor.save(); if (token) await navigate({ pathname: "/app/settings/profile", search: location.search, hash: location.hash }, { state: { ...(location.state && typeof location.state === "object" ? location.state : {}), notificationNotice: token } }); }
  return <div className="company-settings-panel notification-settings-panel"><header><h2 ref={heading} tabIndex={-1}>Notifications &amp; Alerts</h2><button ref={save} type="submit" form="notification-preferences" className="company-save" disabled={!editor.draft || editor.pending}>{editor.pending ? "Saving…" : editor.retry ? "Retry Save Changes" : "Save Changes"}</button></header>
    {editor.loading ? <p className="company-read-state" role="status">Loading notifications…</p> : !editor.draft ? <div className="company-read-state" role="alert"><p>{editor.error}</p><button type="button" onClick={() => { recovery.current = document.activeElement as HTMLElement; editor.reload(); }}>Retry notifications</button></div> : <form id="notification-preferences" noValidate onSubmit={event => { event.preventDefault(); if (!editor.composing.current) void submit(); }} onCompositionStart={() => { editor.composing.current = true; }} onCompositionEnd={() => { editor.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || editor.composing.current)) event.preventDefault(); }}>
      <fieldset disabled={editor.pending} className="notification-checks"><legend className="sr-only">Email and app preferences</legend>{(Object.keys(notificationLabels) as NotificationKey[]).map(key => <label key={key}><input type="checkbox" name={key} checked={editor.draft![key]} onChange={event => editor.edit({ [key]: event.target.checked })}/><span>{notificationLabels[key]}</span></label>)}</fieldset>
      <DesktopNotifications disabled={editor.pending} onClose={() => { editor.composing.current = false; }}/>
      <section className="notification-timer"><label htmlFor="notification-timer">Receive an email alert when your timer runs over this limit</label><div><input id="notification-timer" name="timerMinutes" inputMode="numeric" type="text" maxLength={20} value={editor.draft.timerMinutes} disabled={editor.pending} aria-invalid={!!editor.invalid} aria-describedby="notification-timer-policy" onChange={event => editor.edit({ timerMinutes: event.target.value })}/><span>minutes</span></div>{editor.invalid && <p role="alert" className="company-error">{editor.invalid}</p>}</section>
      {editor.error && <p role="alert" className="company-error notification-error">{editor.error}</p>}
      <div className="company-edit-actions"><button type="button" onClick={() => { editor.cancel(); save.current?.focus(); }}>{editor.pending ? "Cancel save" : "Discard changes"}</button></div>
      <details className="company-local-note"><summary>Local notification state</summary><p data-notification-id={editor.saved?.id} data-notification-revision={editor.saved?.revision}>{editor.saved?.id} · revision {editor.saved?.revision}</p><p id="notification-timer-policy">Local support: whole minutes from 1 to 10080; 360 is a source sample. This stores preferences only, without scheduling mail or changing the timer. User settings persist across workspaces in this app; reload, new tabs and Reset start fresh.</p></details>
    </form>}
  </div>;
}
