import { useLocale } from "@/lib/i18n/use-locale";
import { Eye,EyeOff,LoaderCircle } from "lucide-react";
import type { RefObject } from "react";
import { useEffect,useId,useRef,useState } from "react";
import { passwordStrength } from "../model/auth-validation";

// 기능 : 외부 CAPTCHA 호출 없이 원본 확인 체크와 키보드 선택을 제공한다.
export function LocalCaptcha({ checked, onChange, error, localized = false }: { localized?: boolean; checked: boolean; onChange: (value: boolean) => void; error?: string }) {
  const id = useId(); const { t } = useLocale();
  return <div className="auth-captcha-wrap"><label className="auth-captcha"><input type="checkbox" aria-invalid={!!error} checked={checked} onChange={event => onChange(event.target.checked)} aria-describedby={error ? id : undefined} />
    <span>{localized ? t({ key: "entry.captcha" }) : "I'm not a robot"}</span></label>{error && <p id={id} className="auth-error" role="alert">{error}</p>}</div>;
}
// 기능 : 비밀번호 원문을 컴포넌트 밖에 저장하지 않고 보기 전환·강도·오류를 표시한다.
export function PasswordField({ value, onChange, error, localized = false, strength = true, autoComplete = "new-password", inputId, label, descriptionId, invalid = false }: {
  localized?: boolean;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  strength?: boolean;
  autoComplete?: string;
  inputId?: string;
  label?: string;
  descriptionId?: string;
  invalid?: boolean;
}) {
  const { t } = useLocale();
  const generatedId = useId();
  const id = inputId ?? generatedId;
  const [visible, setVisible] = useState(false); const rating = passwordStrength(value); const [blurred, setBlurred] = useState(false);
  const shortError = strength && value.length > 0 && value.length < 10 && (blurred || !!error);
  const message = shortError ? (localized ? t({ key: "entry.errorShort" }) : "The password must be no less than 10 characters long.") : error;
  // 이유 : 원본 07의 재입력과 08의 Strong을 분리하며 확정 시점은 blur라는 명시적 목 가정이다.
  const showRating = strength && !shortError && (rating !== "Strong" || blurred);
  const descriptions = [shortError && id + "-tooltip", (strength || error) && id + "-hint", descriptionId].filter(Boolean);
  return <div className="auth-field"><div className="auth-label-row"><label htmlFor={id}>{label ?? (localized ? t({ key: "entry.password" }) : "Password")}</label>{showRating && <span className={rating === "Strong" ? "auth-strength" : "auth-error"}>{localized && rating ? t({ key: rating === "Strong" ? "entry.strong" : "entry.weak" }) : rating}</span>}</div>
    <div className="auth-password">{shortError && <span id={id + "-tooltip"} className="auth-password-tooltip" role="alert">{message}</span>}<input id={id} type={visible ? "text" : "password"} value={value} maxLength={128} autoComplete={autoComplete} placeholder="••••••••••••" onChange={event => { setBlurred(false); onChange(event.target.value); }} onBlur={() => setBlurred(true)} aria-invalid={invalid || Boolean(message)} aria-describedby={descriptions.join(" ") || undefined} />
      <button type="button" aria-label={localized ? t({ key: visible ? "entry.hidePassword" : "entry.showPassword" }) : visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button></div>
    {(strength || error) && <p id={id + "-hint"} role={error && !shortError ? "alert" : undefined} className={error && !shortError ? "auth-error" : "auth-hint"}>{(shortError ? undefined : error) || (strength ? (localized ? t({ key: "entry.passwordHint" }) : "Your password must be at least 10 characters") : "")}</p>}</div>;
}
// 기능 : 진행 중 인증의 취소에 초점을 두고 취소·실패 뒤 유실된 초점만 제출 버튼으로 돌려준다.
export function AuthPendingCancel({ onCancel, returnFocusRef, className, children }: { onCancel: () => void; returnFocusRef: RefObject<HTMLButtonElement | null>; className: string; children: string }) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  // 기능 : 폼에 남은 초점만 취소 버튼으로 옮기고 외부 초점을 보존하며 종료 시 복원한다.
  useEffect(function focusCancellation() {
    const target = returnFocusRef.current;
    const cancellation = cancelButton.current;
    const active = document.activeElement;
    if (active === document.body || active === target || active === cancellation || active?.matches("#main-content") || target?.form?.contains(active)) cancellation?.focus({ preventScroll: true });
    // 기능 : 사용자가 옮긴 외부 초점을 보존하고 살아 있는 제출 제어에만 유실된 초점을 복원한다.
    return function restoreFocus() { const active = document.activeElement; if ((active === document.body || active === cancellation) && target?.isConnected && !target.matches(":disabled") && !target.closest("[inert]")) target.focus({ preventScroll: true }); };
  }, [returnFocusRef]);
  return <button ref={cancelButton} type="button" className={className} onClick={onCancel}>{children}</button>;
}
// 기능 : 가입 처리 중 상태와 취소를 표시하고 가려진 입력 대신 취소에 초점을 둔다.
export function SignupProgress({ onCancel, returnFocusRef }: { onCancel: () => void; returnFocusRef: RefObject<HTMLButtonElement | null> }) {
  const { t } = useLocale();
  const cancelButton = useRef<HTMLButtonElement>(null);
  // 기능 : 가려진 제출 폼 대신 취소에 초점을 두고 종료 후 살아 있는 가입 제출로 돌려준다.
  useEffect(function focusProgress() {
    const target = returnFocusRef.current;
    const cancellation = cancelButton.current;
    cancellation?.focus({ preventScroll: true });
    // 기능 : 취소·실패 후 유실된 초점만 가입 제출에 복원하고 사용자가 옮긴 외부 초점은 보존한다.
    return function restoreFocus() {
      const active = document.activeElement;
      if ((active === document.body || active === cancellation) && target?.isConnected && !target.matches(":disabled") && !target.closest("[inert]")) target.focus({ preventScroll: true });
    };
  }, [returnFocusRef]);
  return <div className="auth-progress"><LoaderCircle className="entry-spinner" size={36} aria-hidden="true" /><p role="status">{t({ key: "entry.creating" })}</p><button ref={cancelButton} type="button" onClick={onCancel}>{t({ key: "entry.cancelAttempt" })}</button></div>;
}
