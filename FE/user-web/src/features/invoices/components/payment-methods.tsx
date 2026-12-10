import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { X } from "lucide-react";
import { useEffect,useRef } from "react";
import { useInvoicePaymentStore } from "../data/payment-context";
import { usePaymentFlow } from "../hooks/use-payment-flow";
import { PaymentVerification } from "./payment-verification";

// 기능 : 단일 모달에서 방법 목록과 가상 인증 화면을 교체하고 진입 초점을 보존한다.
export function PaymentMethods({ scope, editable, onClose }: { scope: PreviewScope; editable: boolean; onClose: () => void }) {
  const { state } = useInvoicePaymentStore();
  return <PaymentSession key={`${scope.revision}:${state.contextRevision}`} scope={scope} editable={editable} onClose={onClose} />;
}
// 기능 : 전체 닫기를 현재 흐름의 취소에 연결하고 하나의 Dialog를 유지한다.
function PaymentSession({ scope, editable, onClose }: { scope: PreviewScope; editable: boolean; onClose: () => void }) {
  const flow = usePaymentFlow(scope, onClose);
  return <Dialog title="Payment Methods" description="Manage your payment methods." className="payment-methods-dialog" canRestoreFocus={flow.canRestoreFocus} onClose={flow.close}><PaymentMethodsBody flow={flow} editable={editable} /></Dialog>;
}
  // 기능 : 연결 조회와 카드 사용 설정·인증 코드 입력을 표시한다.
function PaymentMethodsBody({ flow, editable }: { flow: ReturnType<typeof usePaymentFlow>; editable: boolean }) {
  const { state } = useInvoicePaymentStore(); const root = flow.root; const lastScreen = useRef(flow.screen); const lastError = useRef(""); const wasQueryError = useRef(false);
  const full = ["bonsai", "stripe", "returning"].includes(flow.screen); const connected = flow.query.data;
  // 기능 : 같은 네이티브 모달을 유지하면서 인증 화면의 크기와 단계 초점을 적용한다.
  useEffect(function screenLayout() {
    const dialog = root.current?.closest("dialog"); dialog?.classList.toggle("payment-verification-dialog", full);
    if (flow.current() && lastScreen.current !== flow.screen) {
      const target = flow.screen === 'returning' ? '.payment-returning' : full ? 'input[autocomplete=one-time-code]:enabled' : flow.query.isFetching || flow.query.isError ? '[data-payment-query]' : '[role="switch"]:enabled, [data-payment-connect]:enabled';
      flow.focus(target);
      // 이유 : 단계가 먼저 표시되어도 인증 요청이 끝나 입력이 활성화될 때까지 초점 이동을 예약한다.
      if (full ? flow.screen === "returning" || !flow.pending : !flow.query.isFetching) lastScreen.current = flow.screen;
    }
    if (flow.error && lastError.current !== flow.error) flow.focus('[data-payment-error]');
    if (wasQueryError.current && !flow.query.isFetching) flow.focus(flow.query.isError ? '[data-payment-query]' : '[role="switch"]:enabled, [data-payment-connect]:enabled');
    lastError.current = flow.error; if (!flow.query.isFetching) wasQueryError.current = flow.query.isError;
    return function cleanup() { dialog?.classList.remove("payment-verification-dialog"); };
  }, [flow, full, root]);
  // 기능 : 안내를 닫은 뒤 사용 가능한 카드 조작부 또는 모달 제목으로 초점을 복원한다.
  function dismissNotice() { const owned = document.activeElement === document.body || root.current?.querySelector('.payment-notice')?.contains(document.activeElement); if (!flow.dismissNotice() || !owned) return; const dialog = root.current?.closest("dialog"); (root.current?.querySelector<HTMLElement>('[role="switch"]:enabled, .payment-provider [data-payment-connect]:enabled') ?? dialog?.querySelector<HTMLElement>("[data-dialog-heading]"))?.focus(); }
  return <div ref={root} {...flow.formEvents} className="payment-methods-body" data-connection-id={connected?.id} data-account-id={connected?.accountId}>
    {full ? <PaymentVerification flow={flow} /> : <><p className="payment-methods-subtitle">⚡ Get paid 3x faster with online payments</p>
      {flow.query.isPending ? <p role="status" data-payment-query tabIndex={-1}>Loading payment methods…</p> : flow.query.isError ? <p role="alert" data-payment-query tabIndex={-1}>{flow.query.error.message}{state.scenario !== "denied" && <button onClick={() => void flow.retryQuery()}>Retry loading payment methods</button>}</p> : <>
        <section className="payment-provider"><h3 className="stripe-wordmark">stripe</h3>{connected ? <><div className="payment-card-row"><button type="button" role="switch" aria-checked={connected.cardPayments} aria-label="Card Payments" disabled={!editable || flow.pending || flow.query.isFetching} onClick={flow.toggleCard} className="payment-card-switch"><span /></button><div><b>Card Payments</b><small>ⓘ Fees</small></div><span className="payment-card-brands">VISA · AMEX · DISCOVER · ●●</span></div><p className="payment-dashboard">To manage your payout settings, visit your <button onClick={flow.dashboard}>Stripe Dashboard</button></p></> : <><p>Connect your Stripe account or create a new one to start accepting online payments immediately.</p><button data-payment-connect className="payment-connect" disabled={!editable || flow.pending || flow.query.isFetching} onClick={flow.start}>{flow.pending || flow.screen === "connecting" ? "Connecting to Stripe…" : "Connect to Stripe"}</button></>}</section>
        <section className="payment-provider"><h3 className="paypal-wordmark">PayPal</h3><p>Connect your PayPal account or create a new one to start accepting online payments immediately.</p><button className="payment-connect paypal" disabled title="PayPal connection is currently unavailable.">Connect to PayPal</button></section>
      </>}
      {flow.error && <p role="alert" data-payment-error id="payment-error" tabIndex={-1}>{flow.error}</p>}{flow.notice && <div className="payment-notice"><span role="status">{flow.notice}</span><button type="button" aria-label="Dismiss payment notification" onClick={dismissNotice}><X size={18} aria-hidden="true" /></button></div>}

      <p className="payment-support">Have questions? <button type="button" disabled title="External support is unavailable here.">Contact Support</button></p>
    </>}
  </div>;
}
