import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { AuthEntryReturn, AuthIntentSummary, AuthNotice, AuthPendingCancel, LocalCaptcha, PasswordField, useLogin, type AuthEntrySource } from "@/features/mock-auth";
import { authReturnQuery } from "@/features/preview";
import type { PublicIntent } from "@/features/public-web";
import { usePublicExperience } from "@/features/public-web";
import type { FormEvent,KeyboardEvent,MouseEvent } from "react";
import { useRef,useState } from "react";
import { Link,useLocation } from "react-router-dom";

// 기능 : 로그인 이력마다 공개 인계를 연결하고 이전 비밀 초안을 재사용하지 않는다.
export function LoginPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const location = useLocation(); const { intents } = usePublicExperience(); const id = typeof location.state?.publicIntentId === "string" ? location.state.publicIntentId : undefined;
  return <LoginScreen key={location.key} entrySource={entrySource} intentId={id} intent={id ? intents[id] : undefined} />;
}
// 기능 : OneHand 로그인 입력과 기존 목 인증·복구·소셜 안내를 연결한다.
function LoginScreen({ intent, intentId, entrySource }: { intent?: PublicIntent; intentId?: string; entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const location = useLocation(); const form = useLogin(entrySource, intent);
  const [social, setSocial] = useState<{ method: "google" | "apple"; lifetime: typeof form.entry.lifetime } | null>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  // 기능 : 한글 조합 중 Enter를 제출로 해석하지 않는다.
  function guardComposition(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 브라우저 기본 제출 대신 현재 로컬 인증 시도를 실행한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.submit(); }
  // 기능 : 현재 방문의 조합 상태만 제출 가드에 전달한다.
  function beginComposition() { if (form.entry.isCurrent()) form.composing.current = true; }
  // 기능 : 현재 방문에서 끝난 조합만 해제한다.
  function endComposition() { if (form.entry.isCurrent()) form.composing.current = false; }
  // 기능 : 소셜 안내를 현재 방문에 묶고 실제 호출 버튼을 초점 복귀점으로 기록한다.
  function openSocial(event: MouseEvent<HTMLButtonElement>, method: "google" | "apple") { if (!form.entry.isCurrent()) return; event.currentTarget.focus({ preventScroll: true }); setSocial({ method, lifetime: form.entry.lifetime }); }
  // 기능 : 오래된 안내의 닫기 이벤트를 거부한다.
  function closeSocial() { if (form.entry.isCurrent()) setSocial(null); }
  // 기능 : 공개 화면으로 나가는 현재 시도의 로그인 요청을 취소한다.
  function cancelLogin() {
    if (!form.entry.isCurrent()) return false;
    form.cancel();
    return true;
  }
  const issue = form.issue;
  const emailError = issue?.field === "email";
  const passwordError = issue?.field === "password";
  const formError = issue?.field === "form" ? t({
    key: issue.code === "credentials" ? "entry.errorCredentials" : issue.code === "unverified" ? "entry.errorVerify" : "entry.errorRetry",
  }) : undefined;

  return <>
    <section className="auth-card auth-login" aria-labelledby="login-title">
      <h1 id="login-title">{t({ key: "entry.loginTitle" })}</h1>
      <p className="entry-form-description">{t({ key: "entry.loginSub" })}</p>
      <AuthIntentSummary intent={intent} />
      <form noValidate aria-busy={form.pending} onCompositionStart={beginComposition} onCompositionEnd={endComposition} onKeyDown={guardComposition} onSubmit={submit}>
        <fieldset disabled={form.pending}>
          <div className="auth-field">
            <label htmlFor="login-email">{t({ key: "entry.email" })}</label>
            <input id="login-email" type="email" autoComplete="username" placeholder="you@company.com" maxLength={256}
              value={form.email} onChange={event => form.edit("email", event.target.value)}
              aria-invalid={emailError} aria-describedby={emailError ? "login-email-error" : undefined} />
            {emailError && <p id="login-email-error" className="auth-error" role="alert">{t({ key: "entry.errorEmail" })}</p>}
          </div>
          <PasswordField key={form.entry.revision} inputId="login-password" autoComplete="current-password" strength={false} localized
            value={form.password} onChange={value => form.edit("password", value)}
            error={passwordError ? t({ key: "entry.errorPassword" }) : undefined} />
          <LocalCaptcha localized checked={form.captcha} onChange={form.editCaptcha}
            error={issue?.field === "captcha" ? t({ key: "entry.errorCaptcha" }) : undefined} />
          {formError && <p id="login-error" className="auth-error-box" role="alert">{formError}</p>}
          <Button ref={submitButton} className="auth-primary" type="submit" pending={form.pending} pendingLabel={{ key: "entry.loggingIn" }}>{t({ key: "entry.login" })}</Button>
        </fieldset>
      </form>
      {form.pending && <AuthPendingCancel className="auth-cancel-login" onCancel={form.cancel} returnFocusRef={submitButton}>{t({ key: "entry.cancelLogin" })}</AuthPendingCancel>}
      <div className="login-recovery entry-recovery-links">
        <Link to={"/password/reset" + authReturnQuery(location.search)} state={location.state}>{t({ key: "entry.reset" })}</Link>
        <Link to={"/verify-email/request" + authReturnQuery(location.search)} state={location.state}>{t({ key: "entry.resend" })}</Link>
      </div>
      <div className="entry-secondary-auth login-socials">
        <Button variant="secondary" className="auth-social" type="button" disabled={form.pending} onClick={event => openSocial(event, "google")}><img className="auth-provider-logo" src="/brand/auth/google-g.png" alt="" width="20" height="20" /><span>{t({ key: "entry.googleLogin" })}</span></Button>
        <Button variant="secondary" className="auth-social auth-social-apple" type="button" disabled={form.pending} onClick={event => openSocial(event, "apple")}><img className="auth-provider-logo" src="/brand/auth/apple.svg" alt="" width="31" height="44" /><span>{t({ key: "entry.appleLogin" })}</span></Button>
      </div>
    </section>
    {intent && <AuthEntryReturn intentId={intentId} intent={intent} cancel={cancelLogin} />}
    {social?.lifetime === form.entry.lifetime && <Dialog title={t({ key: social.method === "google" ? "entry.googleLogin" : "entry.appleLogin" })} onClose={closeSocial}>
      <p>{t({ key: "entry.socialUnavailable" })}</p>
      <Button type="button" onClick={closeSocial}>{t({ key: "entry.backLogin" })}</Button>
    </Dialog>}
    <AuthNotice entry={form.entry} entrySource={entrySource} />
  </>;
}
