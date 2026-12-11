import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import type { usePaymentFlow } from "../hooks/use-payment-flow";
type Flow = ReturnType<typeof usePaymentFlow>;
// 기능 : 여섯 자리 코드를 직접 입력·붙여넣기하고 키보드로 칸을 이동한다.
function VerificationCode({ flow, stripe }: { flow: Flow; stripe: boolean }) {
  const { t } = useLocale();
  return <><div className={`payment-code ${stripe ? "payment-code-stripe" : ""}`} role="group" aria-label={t({ key: "billing.verification" })}>{Array.from({ length: 6 }, (_, index) => <input key={index} aria-label={t({ key: "billing.digit", values: { count: index + 1 } })} inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} maxLength={1} value={flow.code[index]?.trim() ?? ""} disabled={flow.pending} onPaste={event => { event.preventDefault(); const value = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6); flow.chooseCode(value); event.currentTarget.parentElement?.querySelectorAll("input")[Math.min(value.length, 5)]?.focus(); }} onChange={event => { const value = event.target.value.replace(/\D/g, "").slice(-1); const digits = flow.code.padEnd(6, " ").split(""); digits[index] = value || " "; flow.chooseCode(digits.join("").trimEnd()); if (value) (event.currentTarget.nextElementSibling as HTMLInputElement | null)?.focus(); }} onKeyDown={event => { if (event.key === "ArrowLeft" || (event.key === "Backspace" && !flow.code[index]?.trim())) (event.currentTarget.previousElementSibling as HTMLInputElement | null)?.focus(); if (event.key === "ArrowRight") (event.currentTarget.nextElementSibling as HTMLInputElement | null)?.focus(); }} />)}</div><button type="submit" className="invoice-primary" disabled={flow.pending}>{flow.pending ? t({ key: "billing.verifying" }) : t({ key: "billing.verify" })}</button></>;
}
// 기능 : 결제 설정의 두 인증 단계와 복귀를 OneHand 모달 안에서 표시한다.
export function PaymentVerification({ flow }: { flow: Flow }) {
  const { t, locale } = useLocale();
  const secondStep = flow.screen === "stripe" || flow.screen === "returning";
  const remaining = Math.max(0, Math.ceil(((flow.challenge?.resendAt ?? flow.clock) - flow.clock) / 1000));
  const expired = flow.challenge ? flow.clock >= flow.challenge.expiresAt : false;
  const clockLabel = [Math.floor(remaining / 60), remaining % 60].map(value => String(value).padStart(2, "0")).join(":");

  return <section className="payment-verification-step">
    <Button variant="quiet" onClick={flow.cancelAttempt}>{t({ key: "billing.returnSettings" })}</Button>
    <form onSubmit={flow.submit} {...flow.formEvents}>
      {flow.screen === "returning" ? <div className="payment-returning" tabIndex={-1} aria-busy={flow.pending}>
        <span className="payment-spinner" aria-hidden="true" />
        <p role="status">{t({ key: "billing.returning" })}</p>
        {flow.error && <><p role="alert" data-payment-error id="payment-error" tabIndex={-1}>
          {locale === "en" ? flow.error : t({ key: "billing.verifyError" })}
        </p><Button disabled={flow.pending} onClick={flow.retryReturn}>{t({ key: "billing.retry" })}</Button></>}
      </div> : <>
        <h2>{t({ key: secondStep ? "billing.loginVerify" : "billing.emailVerify" })}</h2>
        <p>{t({ key: secondStep ? "billing.sixDigit" : "billing.codeValid" })}</p>
        <VerificationCode flow={flow} stripe={secondStep} />
        {expired && <p role="alert">{t({ key: "billing.codeExpired" })} {t({ key: secondStep ? "billing.restart" : "billing.requestCode" })}</p>}
        {flow.error && <p role="alert" data-payment-error id="payment-error" tabIndex={-1}>
          {locale === "en" ? flow.error : t({ key: "billing.verifyError" })}
        </p>}
        {!secondStep && <Button variant="secondary" className="payment-resend" disabled={flow.pending || (!expired && remaining > 0)}
          onClick={flow.renew}>{expired || remaining === 0 ? t({ key: "billing.resend" }) : t({ key: "billing.resendIn", values: { time: clockLabel } })}</Button>}
        {flow.notice && <p role="status">{locale === "en" ? flow.notice : t({ key: "billing.codeSent" })}</p>}
      </>}
    </form>
  </section>;
}
