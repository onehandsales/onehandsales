import { personalErrorCopy } from "../model/personal-copy";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect,useRef } from "react";
import { useLocation,useNavigate } from "react-router-dom";
import { useNotificationEditor } from "../hooks/use-notification-editor";
import { notificationLabels,type NotificationKey } from "../model/notification-types";
import { DesktopNotifications } from "./desktop-notifications";
const noticeKeys = { app: "personal.notifyApp", articles: "personal.notifyArticles", features: "personal.notifyFeatures", subscription: "personal.notifySubscription", tasks: "personal.notifyTasks" } as const;
// 기능 : 다섯 알림 선호·타이머 입력과 명시적 저장/취소를 원본 배치로 제공한다.
export function NotificationForm() {
  const { t } = useLocale();
  const editor = useNotificationEditor(), location = useLocation(), navigate = useNavigate(); const save = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null), recovery = useRef<HTMLElement | null>(null);
  // 기능 : 폼 소유 조작에만 복귀 초점을 예약한다.
  function rememberFocus() { const node = document.activeElement as HTMLElement; recovery.current = node === document.body || node.id === "main-content" || node === save.current || node.closest("#notification-preferences, .company-read-state") ? node : null; }
  const readStatus = useRef<HTMLParagraphElement>(null), readRetry = useRef<HTMLButtonElement>(null);
  // 기능 : 현재 조회 Retry의 초점만 진행 안내·재실패 제어·복구된 저장 버튼으로 이어준다.
  useEffect(function restoreFocus() {
    if (!editor.entry.isCurrent() || editor.pending || !recovery.current) return;
    const previous = recovery.current;
    if (document.activeElement !== document.body && document.activeElement !== previous) { recovery.current = null; return; }
    const next = editor.loading ? readStatus.current : !editor.draft ? readRetry.current : save.current && !save.current.disabled ? save.current : heading.current;
    if (next) { next.focus(); recovery.current = editor.loading ? next : null; }
  }, [editor.pending, editor.loading, editor.draft, editor.entry]);
  // 기능 : 저장과 같은 ID 재조회 성공 후에만 프로필 화면으로 이동한다.
  async function submit() { if (!editor.entry.isCurrent()) return; rememberFocus(); const token = await editor.save(); if (token && editor.entry.isCurrent()) await navigate({ pathname: "/app/settings/profile", search: location.search, hash: location.hash }, { state: { ...(location.state && typeof location.state === "object" ? location.state : {}), notificationNotice: token } }); }
  // 기능 : 타이머 검증 오류는 현재 입력에 연결하고 외부 초점을 보존한다.
  useEffect(function focusError() { if (!editor.entry.isCurrent() || !editor.invalid) return; const node = document.activeElement; if (node === document.body || node?.id === "main-content" || node === save.current || node?.closest("#notification-preferences")) document.getElementById("notification-timer")?.focus(); }, [editor.entry, editor.invalid]);
  return <div className="company-settings-panel notification-settings-panel"><header><div><h2 ref={heading} tabIndex={-1}>{t({ key: "personal.notifications" })}</h2><p>{t({ key: "personal.notificationsIntro" })}</p></div><Button ref={save} type="submit" form="notification-preferences" className="company-save" pending={editor.pending} disabled={!editor.draft}>{editor.pending ? (editor.committed ? t({ key: "personal.reloadingNotifications" }) : t({ key: "company.saving" })) : editor.committed ? t({ key: "personal.retryNotificationLookup" }) : editor.retry ? t({ key: "personal.retrySave" }) : t({ key: "company.saveChanges" })}</Button></header>
    {editor.loading ? <p ref={readStatus} tabIndex={-1} className="company-read-state" role="status">{t({ key: "personal.loadingNotifications" })}</p> : !editor.draft ? <div className="company-read-state" role="alert"><p>{personalErrorCopy(editor.error, { key: editor.draft ? "personal.errNotifications" : "personal.errNotificationsRead" }, t)}</p><button ref={readRetry} type="button" onClick={() => { if (editor.reload()) rememberFocus(); }}>{t({ key: "personal.retryNotifications" })}</button></div> : <form data-notification-id={editor.saved?.id} data-notification-revision={editor.saved?.revision} id="notification-preferences" noValidate onSubmit={event => { event.preventDefault(); if (!editor.composition.blocked()) void submit(); }} onCompositionStart={editor.composition.start} onCompositionEnd={editor.composition.end} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) editor.composition.clear(); }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || editor.composition.blocked())) event.preventDefault(); }}>
      <fieldset disabled={editor.pending || editor.committed} className="notification-checks"><legend className="notification-section-title">{t({ key: "personal.notificationsGroup" })}</legend>{(Object.keys(notificationLabels) as NotificationKey[]).map(key => <label key={key}><input type="checkbox" name={key} checked={editor.draft![key]} onChange={event => editor.edit({ [key]: event.target.checked })}/><span>{t({ key: noticeKeys[key] })}</span></label>)}</fieldset>
      <DesktopNotifications disabled={editor.pending || editor.committed} isCurrent={editor.canUseDesktop} onOpenChange={editor.setModalOpen}/>
      <section className="notification-timer"><label htmlFor="notification-timer">{t({ key: "personal.timerHint" })}</label><div><input id="notification-timer" name="timerMinutes" inputMode="numeric" type="text" maxLength={20} value={editor.draft.timerMinutes} disabled={editor.pending || editor.committed} aria-invalid={!!editor.invalid} aria-describedby={editor.invalid ? "notification-timer-error" : undefined} onChange={event => editor.edit({ timerMinutes: event.target.value })}/><span>{t({ key: "personal.minutes" })}</span></div>{editor.invalid && <p id="notification-timer-error" role="alert" className="company-error">{personalErrorCopy(editor.invalid, { key: "personal.errTimer" }, t)}</p>}</section>
      {editor.error && <p role="alert" className="company-error notification-error">{personalErrorCopy(editor.error, { key: editor.draft ? "personal.errNotifications" : "personal.errNotificationsRead" }, t)}</p>}
      <div className="company-edit-actions"><button type="button" onClick={() => { if (editor.cancel()) { rememberFocus(); if (recovery.current) save.current?.focus(); } }}>{editor.pending ? t({ key: "company.cancelSave" }) : t({ key: "company.discard" })}</button></div>

    </form>}
  </div>;
}
