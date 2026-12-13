import { Button } from "@/components/ui/button";
import { AuthPendingCancel, LocalCaptcha, PasswordField, useNewPassword, useResetRequest, type AuthEntrySource } from "@/features/mock-auth";
import { authReturnQuery } from "@/features/preview";
import { useLocale } from "@/lib/i18n/use-locale";
import { useRef, type FormEvent, type KeyboardEvent, type MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";

// 기능 : 기존 확인 경로와 구분한 로컬 비밀번호 재설정 요청·응답을 제공한다.
export function ResetRequestPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const form = useResetRequest(entrySource);
  const location = useLocation();
  const submitButton = useRef<HTMLButtonElement>(null);
  const returnQuery = authReturnQuery(location.search);
  const emailError = form.issue?.field === "email";
  const canContinue = Boolean(form.challenge?.actorId && form.challenge.status === "valid");
  const receipt = canContinue ? "authRecovery.resetReady" : form.challenge?.status === "expired"
    ? "authRecovery.resetUnavailable" : "authRecovery.resetCheck";

  // 기능 : 한국어 조합 중 Enter가 복구 요청을 제출하지 않도록 막는다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault();
  }
  // 기능 : 교체된 도전의 이전 링크는 현재 방문을 이동시키지 못하게 한다.
  function guardLink(event: MouseEvent<HTMLAnchorElement>) { if (!form.isCurrentChallenge()) event.preventDefault(); }
  // 기능 : 현재 방문의 조합 시작만 기록한다.
  function startComposition() { if (form.isCurrentChallenge()) form.composing.current = true; }
  // 기능 : 현재 방문의 조합 종료만 제출 가드에 반영한다.
  function endComposition() { if (form.isCurrentChallenge()) form.composing.current = false; }
  // 기능 : 네이티브 전송 대신 현재 방문의 목 처리를 실행한다.
  function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.submit(); }

  return <>
    <section className="auth-card auth-reset entry-recovery-card" aria-labelledby="reset-title">
      <h1 id="reset-title">{t({ key: "authRecovery.resetTitle" })}</h1>
      {form.sent ? <>
        <div className="auth-reset-message" role="status" tabIndex={-1}>
          <p>{t({ key: receipt })}</p>
        </div>
        {canContinue && <Link className="button button--primary auth-recovery-action" onClick={guardLink} to={"/password/new" + returnQuery}
          state={{ ...location.state, resetChallengeId: form.challenge?.id }}>{t({ key: "authRecovery.resetContinue" })}</Link>}
        <Button id="reset-another-request" variant="quiet" onClick={form.restart}>{t({ key: "authRecovery.resetAnother" })}</Button>
      </> : <>
        <p className="entry-form-description">{t({ key: "authRecovery.resetIntro" })}</p>
        <form noValidate aria-busy={form.pending} onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={handleKeyDown} onSubmit={handleSubmit}>
          <fieldset disabled={form.pending}>
            <div className="auth-field">
              <label htmlFor="reset-email">{t({ key: "entry.email" })}</label>
              <input id="reset-email" type="email" maxLength={256} autoComplete="username" placeholder="you@company.com"
                value={form.email} onChange={event => form.edit(event.target.value)} aria-invalid={emailError}
                aria-describedby={emailError ? "reset-email-error" : undefined} />
              {emailError && <p id="reset-email-error" className="auth-error" role="alert">{t({ key: "entry.errorEmail" })}</p>}
            </div>
            <LocalCaptcha localized checked={form.captcha} onChange={form.editCaptcha}
              error={form.issue?.field === "captcha" ? t({ key: "entry.errorCaptcha" }) : undefined} />
            {form.issue?.field === "form" && <p role="alert" className="auth-error-box">{t({ key: "authRecovery.resetRequestError" })}</p>}
            <Button ref={submitButton} type="submit" className="auth-primary" pending={form.pending}
              pendingLabel={{ key: "authRecovery.resetPreparing" }}>{t({ key: "authRecovery.resetRequest" })}</Button>
          </fieldset>
        </form>
      </>}
      <Link onClick={guardLink} className="auth-reset-verification" to={"/verify-email/request" + returnQuery} state={location.state}>{t({ key: "entry.resend" })}</Link>
    </section>
    <div className="auth-reset-controls entry-recovery-links">
      {form.pending && <AuthPendingCancel onCancel={form.cancel} returnFocusRef={submitButton} className="auth-reset-cancel">{t({ key: "authRecovery.resetCancel" })}</AuthPendingCancel>}
      <Link onClick={guardLink} to={"/login" + returnQuery} state={location.state}>{t({ key: "entry.backLogin" })}</Link>
    </div>
  </>;
}

// 기능 : 현재 재설정 요청에서만 새 비밀번호를 저장하고 원래 로그인 목적지를 보존한다.
export function NewPasswordPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const form = useNewPassword(entrySource);
  const location = useLocation();
  const submitButton = useRef<HTMLButtonElement>(null);
  const returnQuery = authReturnQuery(location.search);
  const weak = form.error === "weak-password";
  const error = form.error ? t({ key: weak ? "authRecovery.resetWeak" : "authRecovery.resetSaveError" }) : undefined;

  // 기능 : 조합 중 Enter와 네이티브 전송을 비밀번호 저장으로 처리하지 않는다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault();
  }
  // 기능 : 교체된 도전의 이전 링크는 현재 방문을 이동시키지 못하게 한다.
  function guardLink(event: MouseEvent<HTMLAnchorElement>) { if (!form.isCurrentChallenge()) event.preventDefault(); }
  // 기능 : 현재 방문의 조합 시작만 기록한다.
  function startComposition() { if (form.isCurrentChallenge()) form.composing.current = true; }
  // 기능 : 현재 방문의 조합 종료만 제출 가드에 반영한다.
  function endComposition() { if (form.isCurrentChallenge()) form.composing.current = false; }
  // 기능 : 네이티브 전송 대신 현재 방문의 목 저장을 실행한다.
  function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.submit(); }

  return <>
    <section className="auth-card auth-reset auth-reset-new entry-recovery-card" aria-labelledby="new-password-title">
      <h1 id="new-password-title">{t({ key: "authRecovery.newTitle" })}</h1>
      {form.valid ? <form noValidate aria-busy={form.pending} onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={handleKeyDown} onSubmit={handleSubmit}>
        <p className="entry-form-description" id="new-password-requirements">{t({ key: "entry.passwordHint" })}</p>
        <fieldset disabled={form.pending}>
          <PasswordField key={form.challenge?.id} inputId="new-password" label={t({ key: "authRecovery.newLabel" })}
            localized strength={false} value={form.password} onChange={form.edit} invalid={weak}
            descriptionId={weak ? "reset-password-error" : "new-password-requirements"} />
          {error && <p id="reset-password-error" className="auth-reset-error auth-error-box" role="alert">{error}</p>}
          <Button ref={submitButton} className="auth-primary" type="submit" pending={form.pending}
            pendingLabel={{ key: "common.saving" }}>{t({ key: "authRecovery.newSave" })}</Button>
        </fieldset>
      </form> : <div className="auth-reset-message" role="status" tabIndex={-1} data-reset-unavailable>
        <p>{t({ key: "authRecovery.resetUnavailable" })}</p>
        <Link onClick={guardLink} to={"/password/reset" + returnQuery} state={location.state}>{t({ key: "authRecovery.resetNewRequest" })}</Link>
      </div>}
      <Link onClick={guardLink} className="auth-reset-verification" to={"/verify-email/request" + returnQuery} state={location.state}>{t({ key: "entry.resend" })}</Link>
    </section>
    <div className="auth-reset-controls entry-recovery-links">
      {form.pending && <AuthPendingCancel onCancel={form.cancel} returnFocusRef={submitButton} className="auth-reset-cancel">{t({ key: "authRecovery.newCancel" })}</AuthPendingCancel>}
      <Link onClick={guardLink} to={"/login" + returnQuery} state={location.state}>{t({ key: "entry.backLogin" })}</Link>
    </div>
  </>;
}
