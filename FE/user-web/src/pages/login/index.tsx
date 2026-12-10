import { AuthIntentSummary } from "@/features/mock-auth";
import { Dialog } from "@/components/ui/dialog";
import { AuthNotice,AuthPendingCancel,LocalCaptcha,LoginChangelog,useLogin,type AuthEntrySource } from "@/features/mock-auth";
import { authReturnQuery } from "@/features/preview";
import type { PublicIntent } from "@/features/public-web";
import { usePublicExperience } from "@/features/public-web";
import type { FormEvent,KeyboardEvent,MouseEvent } from "react";
import { useRef,useState } from "react";
import { Link,useLocation } from "react-router-dom";

// 기능 : 로그인 이력마다 공개 인계를 연결하고 이전 비밀 초안을 재사용하지 않는다.
export function LoginPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const location = useLocation(); const { intents } = usePublicExperience(); const id = typeof location.state?.publicIntentId === "string" ? location.state.publicIntentId : undefined;
  return <LoginScreen key={location.key} entrySource={entrySource} intent={id ? intents[id] : undefined} />;
}
// 기능 : 관찰된 로그인/Changelog와 명시적 로컬 인증·복구·소셜 분기를 조립한다.
function LoginScreen({ intent, entrySource }: { intent?: PublicIntent; entrySource: AuthEntrySource }) {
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
  return <><div className="login-columns"><LoginChangelog entry={form.entry} /><div><section className="auth-card auth-login"><h1>Log in to Bonsai</h1>
    <div className="login-socials"><button type="button" className="auth-social" disabled={form.pending} onClick={event => openSocial(event, "google")}><img src="/bonsai-auth/google.png" alt="" width="24" height="24" />Sign in with Google</button><button type="button" className="auth-social" disabled={form.pending} onClick={event => openSocial(event, "apple")}><img src="/bonsai-auth/apple.png" alt="" width="24" height="24" />Sign in with Apple</button></div>
    <div className="auth-divider"><span>or</span></div>
    <form noValidate aria-busy={form.pending} onCompositionStart={beginComposition} onCompositionEnd={endComposition} onKeyDown={guardComposition} onSubmit={submit}>
      <fieldset disabled={form.pending}><div className="auth-field"><label className="sr-only" htmlFor="login-email">Email</label><input id="login-email" type="email" autoComplete="off" placeholder="Email" maxLength={256} value={form.email} onChange={event => form.edit("email", event.target.value)} aria-invalid={form.issue?.field === "email"} aria-describedby={form.issue?.field === "email" ? "login-error" : undefined} /></div>
        <div className="auth-field"><label className="sr-only" htmlFor="login-password">Password</label><input id="login-password" type="password" autoComplete="off" placeholder="Password" maxLength={128} value={form.password} onChange={event => form.edit("password", event.target.value)} aria-invalid={form.issue?.field === "password"} aria-describedby={form.issue?.field === "password" ? "login-error" : undefined} /></div>
        <LocalCaptcha checked={form.captcha} onChange={form.editCaptcha} error={form.issue?.field === "captcha" ? form.issue.message : undefined} />{form.issue && form.issue.field !== "captcha" && <p id="login-error" className="auth-error-box" role="alert">{form.issue.message}</p>}
        <button ref={submitButton} className="auth-primary" type="submit">{form.pending ? "Logging in..." : "Log in"}</button></fieldset>
    </form>
    {form.pending && <AuthPendingCancel className="auth-cancel-login" onCancel={form.cancel} returnFocusRef={submitButton}>Cancel login</AuthPendingCancel>}
    <div className="login-recovery"><Link to={"/password/reset" + authReturnQuery(location.search)} state={location.state}>Reset Password</Link><Link to={"/verify-email/request" + authReturnQuery(location.search)} state={location.state}>Resend Verification Email</Link></div>
  </section><div className="auth-below"><AuthIntentSummary intent={intent} /></div></div></div>
  {social?.lifetime === form.entry.lifetime && <Dialog title={`${social.method === "google" ? "Google" : "Apple"} sign-in`} onClose={closeSocial}><p>This sign-in method is currently unavailable. Please sign in with your email and password.</p><button type="button" onClick={closeSocial}>Back to login</button></Dialog>}
  <AuthNotice entry={form.entry} entrySource={entrySource} /></>;
}
