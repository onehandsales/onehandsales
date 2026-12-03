import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { authReturnQuery } from "@/features/preview";
import { useEmailVerification, AuthIntentSummary, AuthTools, type AuthEntrySource } from "@/features/mock-auth";

// 기능 : 미수록 이메일 확인을 로컬 도전으로 표시하고 가입의 취소·만료·확인 의도를 전달한다.
export function EmailVerificationPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const location = useLocation(); const form = useEmailVerification(entrySource); const { challenge, pending, error } = form;
  // 기능 : 일반 취소는 요청을 먼저 중단하고 수정 키 이동은 현재 확인 상태를 보존한다.
  function cancelVerification(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!form.cancel()) event.preventDefault();
  }
  return <section className="auth-card auth-boundary"><h1>Check your email ? local preview</h1><p>No email has been sent. This is a sample verification branch, not an observed Bonsai screen.</p>
    {challenge ? <><p>Local link: {challenge.status}</p><p>{form.email}</p><AuthIntentSummary intent={challenge.intent} />{error && <p role="alert">{error}</p>}<button className="auth-primary" type="button" disabled={pending || challenge.status !== "valid"} onClick={() => { void form.confirm(); }}>Confirm sample email</button><button type="button" disabled={pending || challenge.status !== "valid"} onClick={form.expire}>Expire sample link</button></> : <p>This link is unavailable. A refresh clears local verification.</p>}
    <Link to={"/signup" + authReturnQuery(location.search)} state={location.state} onClick={cancelVerification}>Cancel and return to signup</Link><AuthTools /></section>;
}
