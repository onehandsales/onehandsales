import type { usePaymentFlow } from "../hooks/use-payment-flow";
type Flow = ReturnType<typeof usePaymentFlow>;
// 기능 : 여섯 자리 코드를 직접 입력·붙여넣기하고 키보드로 칸을 이동한다.
function VerificationCode({ flow, stripe }: { flow: Flow; stripe: boolean }) {
  return <><div className={`payment-code ${stripe ? "payment-code-stripe" : ""}`} role="group" aria-label="Verification code">{Array.from({ length: 6 }, (_, index) => <input key={index} aria-label={`Digit ${index + 1}`} inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} maxLength={1} value={flow.code[index]?.trim() ?? ""} disabled={flow.pending} onPaste={event => { event.preventDefault(); const value = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6); flow.chooseCode(value); event.currentTarget.parentElement?.querySelectorAll("input")[Math.min(value.length, 5)]?.focus(); }} onChange={event => { const value = event.target.value.replace(/\D/g, "").slice(-1); const digits = flow.code.padEnd(6, " ").split(""); digits[index] = value || " "; flow.chooseCode(digits.join("").trimEnd()); if (value) (event.currentTarget.nextElementSibling as HTMLInputElement | null)?.focus(); }} onKeyDown={event => { if (event.key === "ArrowLeft" || (event.key === "Backspace" && !flow.code[index]?.trim())) (event.currentTarget.previousElementSibling as HTMLInputElement | null)?.focus(); if (event.key === "ArrowRight") (event.currentTarget.nextElementSibling as HTMLInputElement | null)?.focus(); }} />)}</div><button type="submit" className="invoice-primary" disabled={flow.pending}>{flow.pending ? "Verifying…" : "Verify code"}</button></>;
}
// 기능 : Bonsai 가상 인증과 Stripe 공급자 화면의 다른 배치·전환을 구분한다.
export function PaymentVerification({ flow }: { flow: Flow }) {
  const stripe = flow.screen === "stripe" || flow.screen === "returning";
  const remaining = Math.max(0, Math.ceil(((flow.challenge?.resendAt ?? flow.clock) - flow.clock) / 1000)); const expired = flow.challenge ? flow.clock >= flow.challenge.expiresAt : false;
  return <div className={stripe ? "payment-stripe-page" : "payment-bonsai-page"}>
    {stripe && <aside><p className="payment-partner">▣ Bonsai Inc</p><h2>Bonsai Inc partners with Stripe for secure payments.</h2><button type="button" onClick={flow.cancelAttempt}>← Return to Bonsai Inc</button><footer>Powered by <strong>stripe</strong><p>Terms</p><p>Privacy</p><p>English (SG)</p></footer></aside>}
    <main><form onSubmit={flow.submit} {...flow.formEvents}>

      {flow.screen === "returning" ? <div className="payment-returning" tabIndex={-1} aria-busy={flow.pending}><span className="payment-spinner" aria-hidden="true" /><p>Returning to Bonsai Inc<br />You'll be redirected in just a moment.</p>{flow.error && <><p role="alert" data-payment-error id="payment-error" tabIndex={-1}>{flow.error}</p><button className="invoice-primary" type="button" disabled={flow.pending} onClick={flow.retryReturn}>Retry</button></>}</div> : <>
        <h2>{stripe ? "Verify your login" : "Verify your email"}</h2><p>{stripe ? "Enter your 6-digit verification code to continue." : "Your verification code is valid for 10 minutes."}</p>{!stripe && <><p>Please enter it below to continue.</p><div className="payment-keyhole" aria-hidden="true">⚿</div></>}
        {stripe && <h3>Verification code</h3>}<VerificationCode flow={flow} stripe={stripe} />
        {expired && <p role="alert">The code has expired. {stripe ? "Return and restart the connection." : "Request a new code."}</p>}
        {flow.error && <p role="alert" data-payment-error id="payment-error" tabIndex={-1}>{flow.error}</p>}
        {!stripe && <button type="button" className="payment-resend" disabled={flow.pending || (!expired && remaining > 0)} onClick={flow.renew}>{expired || remaining === 0 ? "Resend code" : `Resend code in ${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`}</button>}
        {flow.notice && <p role="status">{flow.notice}</p>}

      </>}
    </form></main>
  </div>;
}
