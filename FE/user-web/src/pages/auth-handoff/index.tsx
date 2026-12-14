import { Button } from "@/components/ui/button";
import { useEmailVerification, type AuthEntrySource } from "@/features/mock-auth";
import { authReturnQuery } from "@/features/preview";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, type MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";

// 기능 : 현재 목 이메일 확인의 상태와 가입 복귀를 같은 화면에서 제공한다.
export function EmailVerificationPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const location = useLocation();
  const form = useEmailVerification(entrySource);
  const { challenge, pending, error } = form;
  const expired = challenge?.status === "expired";
  const confirmButton = useRef<HTMLButtonElement>(null);
  const returnLink = useRef<HTMLAnchorElement>(null);
  const movedFocus = useRef(false);

  // 기능 : 확인 제어가 잠기면 복귀 링크로 초점을 옮기고 재시도 제어가 열리면 돌아온다.
  useEffect(function focusVerificationActions() {
    const active = document.activeElement;
    if (pending || expired) {
      if (active === confirmButton.current || active === document.body) {
        movedFocus.current = pending;
        returnLink.current?.focus();
      }
      return;
    }
    // 이유 : 처리 중 언어 선택 등으로 옮겨 간 외부 초점은 그대로 둔다.
    if (movedFocus.current && active === returnLink.current) confirmButton.current?.focus();
    movedFocus.current = false;
  }, [pending, expired]);

  // 기능 : 일반 취소는 요청을 먼저 중단하고 수정 키 이동은 현재 확인 상태를 보존한다.
  function cancelVerification(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!form.cancel()) event.preventDefault();
  }

  // 기능 : 유효한 목 도전만 가입 확인과 회사 설정으로 연결한다.
  function confirm() { void form.confirm(); }

  return <section className="auth-card auth-boundary entry-recovery-card" aria-labelledby="verify-email-title">
    <h1 id="verify-email-title">{t({ key: "authRecovery.emailVerifyTitle" })}</h1>
    {challenge ? <>
      {!expired && <p className="entry-form-description">{t({ key: "authRecovery.emailVerifyIntro" })}</p>}
      <p className="entry-verify-address">{form.email}</p>
      {expired && <p role="alert" className="auth-error-box">{t({ key: "authRecovery.emailVerifyExpired" })}</p>}
      {error && !expired && <p role="alert" className="auth-error-box">{t({ key: "authRecovery.emailVerifyError" })}</p>}
      <Button ref={confirmButton} className="auth-primary" disabled={expired} pending={pending}
        pendingLabel={{ key: "authRecovery.emailVerifyPending" }} onClick={confirm}>{t({ key: "authRecovery.emailVerifyConfirm" })}</Button>
    </> : <p role="status">{t({ key: "authRecovery.emailVerifyUnavailable" })}</p>}
    <Link ref={returnLink} className="entry-recovery-link" to={"/signup" + authReturnQuery(location.search)} state={location.state}
      onClick={cancelVerification}>{t({ key: "authRecovery.emailVerifyReturn" })}</Link>
  </section>;
}
