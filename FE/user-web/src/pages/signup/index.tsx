import { useLocale } from "@/lib/i18n/use-locale";
import { AuthIntentSummary } from "@/features/mock-auth";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { LocalCaptcha,PasswordField,SignupProgress,useSignup,type AuthEntrySource } from "@/features/mock-auth";
import type { PublicIntent } from "@/features/public-web";
import { publicOriginState,usePublicExperience } from "@/features/public-web";
import type { FormEvent,KeyboardEvent,MouseEvent } from "react";
import { useRef,useState } from "react";
import { Link,useLocation,useNavigate } from "react-router-dom";

// 기능 : 브라우저 이력별 공개 인계를 읽고 가입 폼의 비밀 초안을 다른 이력과 분리한다.
export function SignupPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const location = useLocation(); const { intents } = usePublicExperience();
  const intentId: string | undefined = typeof location.state?.publicIntentId === "string" ? location.state.publicIntentId : undefined;
  return <SignupScreen key={location.key} entrySource={entrySource} intentId={intentId} intent={intentId ? intents[intentId] : undefined} />;
}
// 기능 : 관찰된 가입 입력과 로컬 오류·취소를 연결하고 공개 출발 주소와 상태를 복원한다.
function SignupScreen({ entrySource, intentId, intent }: { entrySource: AuthEntrySource; intentId?: string; intent?: PublicIntent }) {
  const { t } = useLocale();
  const form = useSignup(entrySource, intent); const { clear } = usePublicExperience(); const navigate = useNavigate();
  const [social, setSocial] = useState<typeof form.entry.lifetime | null>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  // 기능 : 명시적 취소에서 출발 초안을 정리하고 공개 페이지의 전체 주소·상태로 돌아간다.
  function cancelSignup() {
    if (!form.entry.isCurrent()) return;
    form.cancel();
    clear(intentId);
    const returnTo = intent?.returnTo ?? "/";
    const returnsToInvoice = Boolean(intent?.invoice && /^\/invoice-generator(?:[?#]|$)/.test(returnTo));
    void navigate(returnTo, {
      replace: true,
      state: publicOriginState(intent?.returnOrigin, intent?.returnOriginKind, intent?.returnState),
      flushSync: returnsToInvoice,
    });
    // 이유 : 청구서 편집으로 돌아간 뒤 바로 확인을 이어갈 수 있도록 호출 버튼을 다시 노출한다.
    if (returnsToInvoice) document.getElementById("invoice-download")?.focus();
  }
  // 기능 : 네이티브 전송 없이 로컬 가입 검증과 제출을 시작한다.
  function submitSignup(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.submit(); }
  // 기능 : 입력 조합 중 Enter로 가입이 실행되는 것을 막는다.
  function guardComposition(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 조합 시작을 제출 가드에 기록한다.
  function beginComposition() { if (form.entry.isCurrent()) form.composing.current = true; }
  // 기능 : 조합 종료 후 일반 제출을 다시 허용한다.
  function endComposition() { if (form.entry.isCurrent()) form.composing.current = false; }
  // 기능 : 로딩에 가려진 약관 링크가 처리 중 화면을 이탈시키지 않게 한다.
  function guardTerms(event: MouseEvent<HTMLAnchorElement>) { if (form.pending || !form.entry.isCurrent()) event.preventDefault(); }
  // 기능 : 현재 가입 방문의 호출 버튼을 초점 복귀점으로 정한 뒤 Google 로컬 안내를 연다.
  function openGoogle(event: MouseEvent<HTMLButtonElement>) { if (!form.entry.isCurrent()) return; event.currentTarget.focus({ preventScroll: true }); setSocial(form.entry.lifetime); }
  // 기능 : 오래된 안내의 닫기 이벤트가 새 방문의 상태를 변경하지 않게 한다.
  function closeGoogle() { if (form.entry.isCurrent()) setSocial(null); }
  return <><section className="auth-card auth-signup" aria-labelledby="signup-title"><h1 id="signup-title">{t({ key: "entry.signupTitle" })}</h1><p className="entry-form-description">{t({ key: "entry.signupSub" })}</p>
    <AuthIntentSummary intent={intent} />
    <form noValidate inert={form.pending} aria-busy={form.pending} onCompositionStart={beginComposition} onCompositionEnd={endComposition} onKeyDown={guardComposition} onSubmit={submitSignup}>
      <fieldset disabled={form.pending}>
        <div className="auth-field"><label htmlFor="signup-email">{t({ key: intent?.invoice ? "entry.workEmail" : "entry.email" })}</label><input id="signup-email" type="email" autoComplete="off" placeholder={intent?.invoice ? "you@company.com" : undefined} value={form.email} maxLength={256} onChange={event => form.edit("email", event.target.value)} aria-invalid={!!form.errors.email} aria-describedby={form.errors.email ? "signup-email-error" : undefined} />{form.errors.email && <p id="signup-email-error" className="auth-error">{t({ key: "entry.errorEmail" })}</p>}</div>
        <div className="auth-field"><label htmlFor="signup-name">{t({ key: "entry.name" })}</label><input id="signup-name" autoComplete="off" placeholder={t({ key: "entry.namePlaceholder" })} value={form.name} maxLength={100} onChange={event => form.edit("name", event.target.value)} aria-invalid={!!form.errors.name} aria-describedby={form.errors.name ? "signup-name-error" : undefined} />{form.errors.name && <p id="signup-name-error" className="auth-error">{t({ key: "entry.errorName" })}</p>}</div>
        <PasswordField key={form.entry.revision} value={form.password} onChange={value => form.edit("password", value)} localized error={form.errors.password ? t({ key: form.password.length < 10 ? "entry.errorShort" : form.password.length > 128 ? "entry.errorLong" : "entry.errorWeak" }) : undefined} />
        <LocalCaptcha localized checked={form.captcha} onChange={form.editCaptcha} error={form.errors.captcha ? t({ key: "entry.errorCaptcha" }) : undefined} />
        <p className="auth-terms">{t({ key: "entry.termsBefore" })} <Link to="/legal/terms" tabIndex={form.pending ? -1 : undefined} aria-disabled={form.pending || undefined} onClick={guardTerms}>{t({ key: "entry.terms" })}</Link>{t({ key: "entry.termsAfter" })}</p>
        {form.failure && <p className="auth-error auth-error-box" role="alert">{t({ key: form.failureCode === "duplicate" ? "entry.errorDuplicate" : "entry.errorRetry" })}</p>}
        <Button ref={submitButton} className="auth-primary" type="submit">{t({ key: "entry.create" })}</Button>
      </fieldset>
    </form>
    <div className="entry-secondary-auth"><button className="auth-social" type="button" onClick={openGoogle} disabled={form.pending}>{t({ key: "entry.googleSignup" })}</button></div>
    {form.pending && <SignupProgress onCancel={form.cancel} returnFocusRef={submitButton} />}
  </section>
  <div className="auth-below"><button className="auth-secondary" type="button" onClick={cancelSignup}>{t({ key: intent?.invoice ? "entry.backInvoice" : "common.cancel" })}</button></div>
  {social === form.entry.lifetime && <Dialog title={t({ key: "entry.googleSignup" })} onClose={closeGoogle}><p>{t({ key: "entry.socialUnavailable" })}</p><button type="button" onClick={closeGoogle}>{t({ key: "entry.backSignup" })}</button></Dialog>}
  </>;
}
