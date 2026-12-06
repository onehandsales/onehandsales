import type { usePaymentFlow } from "../hooks/use-payment-flow";
type Flow = ReturnType<typeof usePaymentFlow>;
// 기능 : 실제 코드 입력 없이 수록된 여섯 칸과 명시적 가상 값 선택을 표시한다.
function DemoCode({ flow, stripe }: { flow: Flow; stripe: boolean }) {
  const expected = stripe ? "654321" : "123456";
  return <><div className={`payment-code ${stripe ? "payment-code-stripe" : ""}`} role="group" aria-label="Demo verification code">{Array.from({ length: 6 }, (_, index) => <input key={index} aria-label={`Demo digit ${index + 1}`} value={flow.code[index] ?? ""} readOnly tabIndex={-1} />)}</div><div className="payment-demo-input"><label>Fictional code only<select aria-invalid={!!flow.error} aria-describedby={flow.error ? "payment-error" : undefined} aria-label={stripe ? "Stripe demo code" : "Bonsai demo code"} value={flow.code} disabled={flow.pending} onChange={event => flow.chooseCode(event.currentTarget.value)}><option value="">Select a demo value</option><option value={expected}>{expected} · valid demo</option><option value="000000">000000 · invalid demo</option></select></label><button type="submit" className="invoice-primary" disabled={flow.pending}>{flow.pending ? "Verifying locally…" : "Verify demo code"}</button></div></>;
}
// 기능 : Bonsai 가상 인증과 Stripe 공급자 화면의 다른 배치·전환을 구분한다.
export function PaymentVerification({ flow }: { flow: Flow }) {
  const stripe = flow.screen === "stripe" || flow.screen === "returning";
  const remaining = Math.max(0, Math.ceil(((flow.challenge?.resendAt ?? flow.clock) - flow.clock) / 1000)); const expired = flow.challenge ? flow.clock >= flow.challenge.expiresAt : false;
  return <div className={stripe ? "payment-stripe-page" : "payment-bonsai-page"}>
    {stripe && <aside><p className="payment-partner">▣ Bonsai Inc</p><h2>Bonsai Inc partners with Stripe for secure payments.</h2><button type="button" onClick={flow.cancelAttempt}>← Return to Bonsai Inc</button><footer>Powered by <strong>stripe</strong><p>Terms</p><p>Privacy</p><p>English (SG)</p></footer></aside>}
    <main><form onSubmit={flow.submit} {...flow.formEvents}>
      <p className="payment-local-note">Local preview · no email, authenticator app or real Stripe account is used.</p>
      {flow.screen === "returning" ? <div className="payment-returning" tabIndex={-1} aria-busy={flow.pending}><span className="payment-spinner" aria-hidden="true" /><p>Returning to Bonsai Inc<br />You'll be redirected in just a moment.</p>{flow.error && <><p role="alert" data-payment-error id="payment-error" tabIndex={-1}>{flow.error}</p><button className="invoice-primary" type="button" disabled={flow.pending} onClick={flow.retryReturn}>Retry local return</button></>}</div> : <>
        <h2>{stripe ? "Verify your login" : "Verify your demo email"}</h2><p>{stripe ? "To continue, select the fictional 6-digit verification code below." : "A fictional code for owner@example.test is ready. This demo code is valid for 10 minutes."}</p>{!stripe && <><p>Please enter it below to continue.</p><div className="payment-keyhole" aria-hidden="true">⚿</div></>}
        {stripe && <h3>Verification code</h3>}<DemoCode flow={flow} stripe={stripe} />
        {expired && <p role="alert">The demo code expired. {stripe ? "Return and restart the local connection." : "Renew the local code."}</p>}
        {flow.error && <p role="alert" data-payment-error id="payment-error" tabIndex={-1}>{flow.error}</p>}
        {!stripe && <button type="button" className="payment-resend" disabled={flow.pending || (!expired && remaining > 0)} onClick={flow.renew}>{expired || remaining === 0 ? "Renew demo code" : `Resend code in ${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`}</button>}
        {flow.notice && <p role="status">{flow.notice}</p>}
        {stripe && <p className="payment-stripe-disclaimer">The recorded provider screen shows reCAPTCHA and hCaptcha notices. No CAPTCHA service runs in this local preview.</p>}
      </>}
    </form></main>
  </div>;
}
