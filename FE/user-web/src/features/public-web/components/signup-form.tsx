import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, ChangeEvent, KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePublicExperience } from "../data/public-context";
import type { PublicIntentOptions } from "../data/public-context";

// 기능 : 현재 공개 이력의 이메일·조합 입력을 검증하고 복귀 상태와 함께 로컬 가입에 인계한다.
export function SignupForm({ source = "hero-email", placeholder, buttonLabel, intentOptions }: { source?: string; placeholder?: string; buttonLabel?: string; intentOptions?: PublicIntentOptions }) {
  const { t } = useLocale();
  const { scope, emails, setEmail, start } = usePublicExperience();
  const { key: locationKey, pathname, search, hash, state } = useLocation();
  const email = emails[pathname] ?? "";
  const id = useId();
  const [error, setError] = useState(false);
  const composing = useRef(false);
  const submitted = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  // 기능 : 같은 경로의 새 이력이나 실행 범위에서는 이전 조합 잠금과 검증 오류를 폐기하고 이메일 초안은 공급자 정책을 따른다.
  useEffect(function releasePreviousInputState() { composing.current = false; setError(false); }, [locationKey, scope]);
  // 기능 : 조합·중복 제출을 막고 유효한 이메일과 출발 상태를 함께 인계한다.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // 1. 실제 폼 전송과 조합 중 Enter를 막아 로컬 입력을 보존한다.
    event.preventDefault();
    if (composing.current || submitted.current) return;
    // 2. 검증 실패는 입력 초점을 돌리고 성공할 때만 메모리 인계를 고정한다.
    if (!email.trim() || !input.current?.validity.valid) {
      setError(true); input.current?.focus(); return;
    }
    // 이유 : 같은 이벤트 주기의 연속 제출도 history에 가입 화면을 두 번 쌓지 않는다.
    submitted.current = true;
    setError(false);
    const publicIntentId = start(source, pathname, true, { returnTo: pathname + search + hash, returnState: state, ...intentOptions });
    // 이유 : 직후 새 이력이나 뒤로가기가 들어와도 이전 제출 잠금이 남지 않도록 가입 이동을 먼저 반영한다.
    void navigate("/signup", { state: { publicIntentId }, flushSync: true });
  }
  // 기능 : 수정한 초안을 보존하고 이전 검증 오류를 해제한다.
  function handleChange(event: ChangeEvent<HTMLInputElement>) { setEmail(pathname, event.currentTarget.value); setError(false); }
  // 기능 : 한글 등 입력 조합의 시작을 제출 가드에 반영한다.
  function beginComposition() { composing.current = true; }
  // 기능 : 입력 조합이 끝난 뒤 일반 제출을 다시 허용한다.
  function endComposition() { composing.current = false; }
  // 기능 : 조합 종료 직후의 229 이벤트를 포함해 조합 확정 Enter의 가입 인계를 막는다.
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
  }
  return <form className="public-signup-form" noValidate onSubmit={handleSubmit}>
    <label className="sr-only" htmlFor={id}>{t({ key: "publicSite.email" })}</label>
    <div className="public-email-pill"><input ref={input} id={id} type="email" required maxLength={256} autoComplete="email"
      value={email} placeholder={placeholder ?? t({ key: "publicSite.emailPlaceholder" })} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
      onChange={handleChange} onCompositionStart={beginComposition} onCompositionEnd={endComposition} onKeyDown={handleKeyDown} />
      <button className="public-button" type="submit">{buttonLabel ?? t({ key: "publicSite.startFree" })}</button></div>
    {error && <p id={`${id}-error`} className="public-input-error" role="alert">{t({ key: "publicSite.emailError" })}</p>}
  </form>;
}
