import { Button } from "@/components/ui/button";
import { AuthPendingCancel, useTwoFactor, type AuthEntrySource } from "@/features/mock-auth";
import { authReturnQuery } from "@/features/preview";
import { useLocale } from "@/lib/i18n/use-locale";
import { useRef, type FormEvent, type KeyboardEvent, type MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";

// 기능 : 추가 확인을 방문별로 조립해 같은 주소의 새 이력에도 이전 코드 초안을 남기지 않는다.
export function TwoFactorPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const location = useLocation();
  return <TwoFactorScreen key={location.key} entrySource={entrySource} />;
}

// 기능 : 현재 로컬 추가 확인의 입력·만료·재시도 및 로그인 복귀를 표시한다.
function TwoFactorScreen({ entrySource }: { entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const form = useTwoFactor(entrySource);
  const { challenge } = form;
  const location = useLocation();
  const submitButton = useRef<HTMLButtonElement>(null);
  const expired = challenge?.status === "expired";
  const error = expired || form.error ? t({ key: expired ? "authRecovery.factorExpired" :
    form.error === "factor-incorrect" ? "authRecovery.factorIncorrect" : "authRecovery.factorRetry" }) : undefined;

  // 기능 : 현재 도전의 조합 시작만 제출 가드에 기록한다.
  function beginComposition() { if (form.isCurrentChallenge()) form.composing.current = true; }
  // 기능 : 현재 도전의 조합 종료만 제출 가드에서 해제한다.
  function endComposition() { if (form.isCurrentChallenge()) form.composing.current = false; }
  // 기능 : 조합 중에 누른 Enter는 코드 제출로 해석하지 않는다.
  function guardComposition(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault();
  }
  // 기능 : 네이티브 전송 대신 현재 도전의 로컬 확인을 요청한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.submit(); }
  // 기능 : 이전 도전의 취소를 거부하고 현재 도전이나 빈 화면의 복귀를 허용한다.
  function guardCancel(event: MouseEvent<HTMLAnchorElement>) { if (!form.isCurrentChallenge()) event.preventDefault(); }

  return <section className="auth-card auth-boundary entry-recovery-card" aria-labelledby="factor-title">
    <h1 id="factor-title">{t({ key: "authRecovery.factorTitle" })}</h1>
    {challenge ? <>
      <p className="entry-form-description" id="factor-instructions">{t({ key: "authRecovery.factorIntro" })}</p>
      <form aria-busy={form.pending} onCompositionStart={beginComposition} onCompositionEnd={endComposition} onKeyDown={guardComposition} onSubmit={submit}>
        <div className="auth-field">
          <label htmlFor="factor-code">{t({ key: "authRecovery.factorCode" })}</label>
          <input ref={form.input} className="auth-factor-code" id="factor-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={form.code} disabled={form.pending || expired} onChange={event => form.edit(event.target.value)}
            aria-invalid={Boolean(error)} aria-describedby={error ? "factor-error" : "factor-instructions"} />
        </div>
        {error && <p id="factor-error" role="alert" className="auth-error-box">{error}</p>}
        <Button ref={submitButton} className="auth-primary" type="submit" disabled={expired} pending={form.pending}
          pendingLabel={{ key: "common.loading" }}>{t({ key: "authRecovery.factorConfirm" })}</Button>
      </form>
      {form.pending && <AuthPendingCancel onCancel={form.cancel} returnFocusRef={submitButton} className="auth-cancel-login">{t({ key: "authRecovery.factorCancel" })}</AuthPendingCancel>}
      <button ref={form.renewButton} type="button" className="auth-secondary" disabled={form.pending} onClick={form.renew}>{t({ key: "authRecovery.factorRenew" })}</button>
    </> : <p role="status">{t({ key: "authRecovery.factorUnavailable" })}</p>}
    <Link className="entry-recovery-link" to={"/login" + (challenge ? "?returnTo=" + encodeURIComponent(challenge.returnTo) : authReturnQuery(location.search))}
      state={location.state} onClick={guardCancel}>{t({ key: "entry.backLogin" })}</Link>
  </section>;
}
