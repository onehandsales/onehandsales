import { useTwoFactor,type AuthEntrySource } from "@/features/mock-auth";
import type { FormEvent,KeyboardEvent,MouseEvent } from "react";
import { Link,useLocation } from "react-router-dom";

// 기능 : 추가 확인을 방문별로 조립해 같은 주소의 새 이력에도 이전 코드 초안을 남기지 않는다.
export function TwoFactorPage({ entrySource }: { entrySource: AuthEntrySource }) {
  const location = useLocation();
  return <TwoFactorScreen key={location.key} entrySource={entrySource} />;
}
// 기능 : 원본에 없는 로컬 도전의 표시·입력·취소 제어만 조립한다.
function TwoFactorScreen({ entrySource }: { entrySource: AuthEntrySource }) {
  const form = useTwoFactor(entrySource); const { challenge } = form; const location = useLocation();
  // 기능 : 현재 도전의 조합 시작만 제출 가드에 기록한다.
  function beginComposition() { if (form.isCurrentChallenge()) form.composing.current = true; }
  // 기능 : 현재 도전의 조합 종료만 제출 가드에서 해제한다.
  function endComposition() { if (form.isCurrentChallenge()) form.composing.current = false; }
  // 기능 : 조합 중이거나 조합 키코드인 Enter를 코드 제출로 해석하지 않는다.
  function guardComposition(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 네이티브 전송 대신 현재 도전의 로컬 확인을 요청한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.submit(); }
  // 기능 : 이전 도전의 취소는 거부하고 현재 도전 또는 도전 부재 화면의 정상 복귀는 유지한다.
  function guardCancel(event: MouseEvent<HTMLAnchorElement>) { if (!form.isCurrentChallenge()) event.preventDefault(); }
  return <section className="auth-card auth-boundary"><h1>Two-factor authentication</h1>
    {challenge ? <><form aria-busy={form.pending} onCompositionStart={beginComposition} onCompositionEnd={endComposition} onKeyDown={guardComposition} onSubmit={submit}><label htmlFor="factor-code">Verification code</label><input ref={form.input} className="auth-factor-code" id="factor-code" inputMode="numeric" autoComplete="off" maxLength={6} value={form.code} disabled={form.pending || challenge.status !== "valid"} onChange={event => form.edit(event.target.value)} aria-invalid={!!form.error} aria-describedby={form.error ? "factor-error" : undefined} />{form.error && <p id="factor-error" role="alert" className="auth-error">{form.error}</p>}<button className="auth-primary" type="submit" disabled={form.pending || challenge.status !== "valid"}>Verify code</button></form>
      <button ref={form.renewButton} type="button" onClick={form.renew}>Request another code</button></> : <p>This verification has expired. Please sign in again.</p>}
    <Link to={"/login" + (challenge ? "?returnTo=" + encodeURIComponent(challenge.returnTo) : "")} state={location.state} onClick={guardCancel}>Cancel and return to login</Link></section>;
}
