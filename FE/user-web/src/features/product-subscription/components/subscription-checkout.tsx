import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { usePersonalName } from "@/features/account-settings";
import { Check,LockKeyhole } from "lucide-react";
import { useEffect,useRef,useState,type KeyboardEvent } from "react";
import type { useSubscription } from "../hooks/use-subscription";
import { useSubscriptionComposition } from "../hooks/use-subscription-composition";
import { cardInputResult,type CardInput } from "../model/card-input";
import { planChoices,subscriptionMoney,subscriptionQuote,type BillingCycle } from "../model/subscription";
import { SubscriptionLookupStatus } from "./subscription-lookup-status";

// 기능 : 원본 플랜/결제/추가 확인 구성을 가상 표본으로 표시하고 업무 저장은 hook에 위임한다.
export function SubscriptionCheckout({ flow }: { flow: ReturnType<typeof useSubscription> }) {
  const composing = useSubscriptionComposition(`${flow.entry.key}:${flow.epoch}`, flow.isCurrent), [boundary, setBoundary] = useState(false), root = useRef<HTMLDivElement>(null), previousStep = useRef(flow.step);
  const name = usePersonalName(); const [card, setCard] = useState<CardInput>({ name, number: "", expiry: "", cvc: "" });
  // 기능 : 카드 초안은 이 모달에만 보관하고 입력 상태만 목 구독에 전달한다.
  function editCard(field: keyof CardInput, value: string) { if (!flow.isCurrent() || busy || verification) return; setCard(previous => ({ ...previous, [field]: value })); }
  const verification = flow.step === "verification" || flow.step === "verifying";
  const busy = ["verifying", "saving", "reloading"].includes(flow.step) || (!flow.isReady() && flow.step !== "reload-error"), quote = subscriptionQuote(flow.cycle);
  // 기능 : 단계 변경으로 사라진 조작 요소의 초점만 제목으로 복구하고 살아 있는 닫기 초점은 유지한다.
  useEffect(function restoreStepFocus() {
    const changed = previousStep.current !== flow.step; previousStep.current = flow.step;
    if (!changed || !flow.isCurrent()) return;
    if (document.activeElement !== document.body && document.activeElement?.isConnected) return;
    const heading = flow.step === "plans" ? root.current?.closest("dialog")?.querySelector<HTMLElement>("[data-dialog-heading]") : root.current?.querySelector<HTMLElement>("[data-step-heading]");
    heading?.focus();
  }, [flow]);
  // 기능 : 조합 중 키보드 실행을 막되 Escape 취소는 허용한다.
  function guardComposition(event: KeyboardEvent) { if ((event.key === "Enter" || event.key === " ") && (!flow.isCurrent() || composing.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 취소 시 조합 상태와 로컬 안내를 함께 폐기한다.
  function close() { if (!flow.isCurrent()) return; composing.clear(); flow.close(); }
  // 기능 : 확인 창 취소 뒤 상위 제출의 조합 차단이 남지 않게 한다.
  function cancelVerification() { if (!flow.isCurrent()) return; composing.clear(); flow.cancelVerification(); }
  // 기능 : 조합이 끝난 명시적 버튼만 가입 단계 명령을 실행한다.
  function execute(action: () => void) { if (flow.isCurrent() && !composing.blocked()) action(); }
  // 기능 : 현재 조회의 유효한 실행에서만 가상 입력 오류 초점을 돌리고 이전 조회 제어는 거부한다.
  function begin() { if (!flow.isCurrent() || !flow.canWrite() || composing.blocked()) return; flow.selectFixture(cardInputResult(card)); if (!flow.begin() && flow.isCurrent()) root.current?.querySelector<HTMLInputElement>("[data-card-number]")?.focus(); }
  // 기능 : 같은 주기 재선택은 입력을 보존하고 다른 주기는 이전 확인 의도를 폐기한다.
  function selectCycle(cycle: BillingCycle) { flow.selectCycle(cycle); }
  return <Dialog className={`subscription-checkout ${flow.step === "plans" ? "" : "checkout-form"}`} title={flow.step === "plans" ? "Choose your subscription plan" : "Subscribe to Bonsai"} onClose={close} canRestoreFocus={flow.entry.isCurrent}>
    <img className="subscription-logo" src="/bonsai-auth/logo.png" alt="bonsai"/>
    <img className="subscription-leaf right" src="/bonsai-company/636e402149cf125413320bca_branch%202.webp" alt=""/>
    <img className="subscription-leaf left" src="/bonsai-company/636e402149cf125413320bca_branch%202.webp" alt=""/>
    <div ref={root} onCompositionStart={composing.start} onCompositionEnd={composing.end} onKeyDown={guardComposition}>
      {!verification && <SubscriptionLookupStatus flow={flow}/>}
      {flow.step === "plans" ? <>
        <div className="subscription-plan-grid" role="group" aria-label="Subscription plan">
          {planChoices.map(plan => <button type="button" key={plan.id} data-plan={plan.id} disabled={busy} className={`subscription-plan ${flow.plan === plan.id ? "selected" : ""}`} aria-pressed={flow.plan === plan.id} onClick={() => execute(() => flow.selectPlan(plan.id))}>
            {plan.id === "professional" && <span className="subscription-recommended">RECOMMENDED</span>}
            <span className="subscription-check" aria-hidden="true">{flow.plan === plan.id && <Check size={18}/>}</span>
            <span className="subscription-audience">{plan.audience}</span><strong>{plan.name}</strong><hr/>
            <b>{plan.id === "starter" ? "Included in Starter:" : `Everything in ${plan.id === "professional" ? "Starter" : "Professional"}, plus:`}</b>
            <span className="subscription-benefits">{plan.features.map(feature => <span key={feature}><Check size={18} aria-hidden="true"/>{feature}</span>)}</span>
          </button>)}
        </div>
        <Button className="subscription-choose" data-choose-plan disabled={busy} onClick={() => execute(flow.choose)}>Choose {planChoices.find(plan => plan.id === flow.plan)?.name}</Button>
        {flow.error && <p role="alert" className="subscription-error">{flow.error}</p>}

      </> : <div className="subscription-checkout-box">
        <section className="subscription-card-entry" aria-busy={busy}>
          <h3 tabIndex={-1} data-step-heading>Subscribe to Bonsai</h3><div className="subscription-card-title"><h4>Credit card details</h4><span aria-hidden="true">VISA · AMEX · DISCOVER · ●●</span></div>
          {flow.step === "checkout" || verification ? <>
            <label className="sr-only" htmlFor="cardholder-name">Cardholder name</label><input id="cardholder-name" autoComplete="off" value={card.name} maxLength={100} disabled={verification || busy} onChange={event => editCard("name", event.target.value)} />
            <div className="subscription-card-fields"><label><span className="sr-only">Card number</span><input data-card-number aria-required="true" aria-invalid={flow.step === "checkout" && !!flow.error} aria-describedby={flow.error ? "subscription-checkout-error" : undefined} inputMode="numeric" autoComplete="off" placeholder="Card number" maxLength={23} value={card.number} disabled={verification || busy} onChange={event => editCard("number", event.target.value)} /></label><input aria-label="Expiry date" inputMode="numeric" autoComplete="off" maxLength={7} placeholder="MM / YY" value={card.expiry} disabled={verification || busy} onChange={event => editCard("expiry", event.target.value)} /><input aria-label="Security code" type="password" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="CVC" value={card.cvc} disabled={verification || busy} onChange={event => editCard("cvc", event.target.value)} /></div>
            <Button data-subscribe onClick={begin} disabled={verification || busy}>Subscribe</Button>
          </> : <>
            <div className="subscription-card-summary" data-subscription-request={flow.intent?.id}>Card •••• {card.number.replace(/\s/g, "").slice(-4)}</div>

            <Button data-confirm-subscription disabled={busy} onClick={() => execute(() => { void flow.commit(); })}>{flow.step === "saving" ? "Processing…" : flow.step === "reloading" ? "Reloading saved subscription…" : flow.step === "reload-error" ? "Retry saved result" : flow.error ? "Retry subscription" : "Subscribe"}</Button>
            {!["reload-error", "reloading"].includes(flow.step) && <button className="subscription-text-link" disabled={busy} onClick={() => execute(flow.editPayment)}>Edit card details</button>}

          </>}
          {flow.error && !verification && <p id="subscription-checkout-error" role="alert" className="subscription-error">{flow.error}</p>}
          <p className="subscription-secure"><LockKeyhole size={16} aria-hidden="true"/> Guaranteed safe & secure payments</p>
          <img className="subscription-rating" src="/bonsai-auth/setup-ratings.png" alt="G2 Top software and best app for entrepreneurs, 4.7" />
        </section>
        <aside className="subscription-total"><h4>Starter Plan <button className="subscription-text-link" disabled={busy || verification || flow.step === "reload-error"} onClick={() => execute(flow.backToPlans)}>(change)</button></h4>
          <div className="subscription-cycles" role="group" aria-label="Billing cycle">{(["yearly", "monthly"] as const).map(cycle => <button data-cycle={cycle} key={cycle} disabled={busy || verification || flow.step === "reload-error"} aria-pressed={flow.cycle === cycle} onClick={() => execute(() => selectCycle(cycle))}><b>{cycle.toUpperCase()}</b>{cycle === "yearly" && <span>Save $48</span>}<strong>${cycle === "yearly" ? "21" : "25"}<small> / month</small></strong></button>)}</div>
          <div className="subscription-total-amount"><strong>Total</strong><strong data-total-minor={quote.totalMinor}>{subscriptionMoney(quote.totalMinor)}</strong></div>
          <p>Your subscription will renew automatically every {flow.cycle === "yearly" ? "year" : "month"}. You can cancel anytime.</p>
          <button className="subscription-text-link" onClick={() => execute(() => setBoundary(value => !value))} disabled={busy || verification}>Add Promo Code</button>
          {boundary && <p role="status">Promotion codes are not applied at this time. The displayed total is unchanged.</p>}
        </aside>
      </div>}
      {verification && <Dialog className="subscription-verification" title="One more step before you're done" onClose={cancelVerification} canRestoreFocus={flow.entry.isCurrent}>
        <SubscriptionLookupStatus flow={flow}/>
        <p>Select the checkbox below.</p><label className="subscription-human"><input type="checkbox" data-human checked={flow.checked} disabled={busy} onChange={event => flow.setChecked(event.target.checked)}/>I am human<span>hCaptcha</span></label>

        {flow.error && <p role="alert">{flow.error}</p>}
        <Button data-verify disabled={!flow.checked || busy} onClick={() => execute(() => { void flow.verify(); })}>{busy ? "Checking…" : flow.error ? "Retry confirmation" : "Continue"}</Button>
      </Dialog>}
    </div>
  </Dialog>;
}
