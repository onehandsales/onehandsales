import { useEffect, useRef, type ChangeEvent } from "react";
import { X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { MockStripeAccount, PaymentScenario } from "../model/payment-types";
import { useInvoicePaymentStore } from "../data/payment-context";
import { usePaymentFlow } from "../hooks/use-payment-flow";
import { PaymentVerification } from "./payment-verification";

// 기능 : 단일 모달에서 방법 목록과 가상 인증 화면을 교체하고 진입 초점을 보존한다.
export function PaymentMethods({ scope, editable, onClose }: { scope: PreviewScope; editable: boolean; onClose: () => void }) {
  const { state } = useInvoicePaymentStore();
  return <Dialog title="Payment Methods" className="payment-methods-dialog" onClose={onClose}><PaymentMethodsBody key={`${scope.revision}:${state.scenario}`} scope={scope} editable={editable} onClose={onClose} /></Dialog>;
}
// 기능 : 연결 조회·허용된 카드 변경과 가상 검증 도구를 표시한다.
function PaymentMethodsBody({ scope, editable, onClose }: { scope: PreviewScope; editable: boolean; onClose: () => void }) {
  const { store, state } = useInvoicePaymentStore(); const flow = usePaymentFlow(scope, onClose); const root = useRef<HTMLDivElement>(null); const lastScreen = useRef(flow.screen);
  const full = ["bonsai", "stripe", "returning"].includes(flow.screen); const connected = flow.query.data;
  // 기능 : 같은 네이티브 모달을 유지하면서 인증 화면의 크기와 단계 초점을 적용한다.
  useEffect(function screenLayout() { const dialog = root.current?.closest("dialog"); dialog?.classList.toggle("payment-verification-dialog", full); if (lastScreen.current !== flow.screen && (full || !flow.query.isFetching)) { root.current?.querySelector<HTMLElement>(full ? "select:enabled, button:enabled" : "[data-payment-connect], [role=switch]")?.focus(); lastScreen.current = flow.screen; } return function cleanup() { dialog?.classList.remove("payment-verification-dialog"); }; }, [flow.screen, full, flow.query.isFetching]);
  // 기능 : 장애 변경은 저장 연결을 유지하고 진행 인증 초안을 새로 시작한다.
  function changeScenario(event: ChangeEvent<HTMLSelectElement>) { store.setScenario(event.currentTarget.value as PaymentScenario); }
  // 기능 : 가상 계정 선택만 전달하며 실제 계정 입력은 받지 않는다.
  function changeAccount(event: ChangeEvent<HTMLSelectElement>) { flow.chooseAccount(event.currentTarget.value as MockStripeAccount); }
  // 기능 : 안내를 닫은 뒤 사용 가능한 카드 조작부 또는 모달 제목으로 초점을 복원한다.
  function dismissNotice() { flow.dismissNotice(); const dialog = root.current?.closest("dialog"); (root.current?.querySelector<HTMLElement>('[role="switch"]:enabled, .payment-provider [data-payment-connect]:enabled') ?? dialog?.querySelector<HTMLElement>("[data-dialog-heading]"))?.focus(); }
  return <div ref={root} className="payment-methods-body" data-connection-id={connected?.id} data-account-id={connected?.accountId}>
    {full ? <PaymentVerification flow={flow} /> : <><p className="payment-methods-subtitle">⚡ Get paid 3x faster with online payments</p><p className="payment-local-note">Local preview · no real authentication or payments.</p>
      {flow.query.isPending ? <p role="status">Loading payment methods…</p> : flow.query.isError ? <p role="alert">{flow.query.error.message}{state.scenario !== "denied" && <button onClick={() => void flow.query.refetch()}>Retry loading payment methods</button>}</p> : <>
        <section className="payment-provider"><h3 className="stripe-wordmark">stripe</h3>{connected ? <><div className="payment-card-row"><button type="button" role="switch" aria-checked={connected.cardPayments} aria-label="Card Payments" disabled={!editable || flow.pending || flow.query.isFetching} onClick={flow.toggleCard} className="payment-card-switch"><span /></button><div><b>Card Payments</b><small>ⓘ Fees</small></div><span className="payment-card-brands">VISA · AMEX · DISCOVER · ●●</span></div><p className="payment-dashboard">To manage your payout settings, visit your <button onClick={flow.dashboard}>Stripe Dashboard</button></p></> : <><p>Connect your Stripe account or create a new one to start accepting online payments immediately.</p><button data-payment-connect className="payment-connect" disabled={!editable || flow.pending || flow.query.isFetching} onClick={flow.start}>{flow.pending || flow.screen === "connecting" ? "Connecting to Stripe…" : "Connect to Stripe"}</button></>}</section>
        <section className="payment-provider"><h3 className="paypal-wordmark">PayPal</h3><p>Connect your PayPal account or create a new one to start accepting online payments immediately.</p><button className="payment-connect paypal" disabled title="PayPal connection is outside this local preview.">Connect to PayPal</button></section>
      </>}
      {flow.error && <p role="alert">{flow.error}</p>}{flow.notice && <div className="payment-notice"><span role="status">{flow.notice}</span><button type="button" aria-label="Dismiss payment notification" onClick={dismissNotice}><X size={18} aria-hidden="true" /></button></div>}
      <details className="payment-preview-controls"><summary>Local connection controls</summary><label>Fictional account<select aria-label="Fictional Stripe account" value={flow.account} disabled={flow.pending || flow.lockedAccount || !editable} onChange={changeAccount}><option value="stripe-demo-a">Demo A · stripe-a@example.test</option><option value="stripe-demo-b">Demo B · stripe-b@example.test</option></select></label>{connected && <><p>Connected locally: {connected.email}<br />{connected.id}</p><button data-payment-connect disabled={!editable || flow.pending || flow.query.isFetching} onClick={flow.start}>Reconnect demo account</button></>}{flow.lockedAccount && <button onClick={flow.cancelAttempt}>Cancel connection attempt</button>}</details>
    </>}
    {!full && <label className="payment-scenario">Payment scenario<select aria-label="Payment scenario" value={state.scenario} onChange={changeScenario}>{["normal", "slow", "read-error", "connect-error", "callback-error", "toggle-error", "expired", "denied"].map(value => <option key={value}>{value}</option>)}</select></label>}
  </div>;
}
