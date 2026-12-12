import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { subscriptionError, subscriptionFeature } from "../model/subscription-copy";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { usePersonalName } from "@/features/account-settings";
import { Check } from "lucide-react";
import { useEffect,useRef,useState,type KeyboardEvent } from "react";
import type { useSubscription } from "../hooks/use-subscription";
import { useSubscriptionComposition } from "../hooks/use-subscription-composition";
import { validateCardInput,type CardInput } from "../model/card-input";
import { paymentFixtureError,planChoices,subscriptionMoney,subscriptionQuote,type BillingCycle } from "../model/subscription";
import { SubscriptionLookupStatus } from "./subscription-lookup-status";

// 기능 : 원본 플랜/결제/추가 확인 구성을 가상 표본으로 표시하고 업무 저장은 hook에 위임한다.
export function SubscriptionCheckout({ flow }: { flow: ReturnType<typeof useSubscription> }) {
  const { t } = useLocale();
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
  function begin() {
    if (!flow.isCurrent() || !flow.canWrite() || composing.blocked()) return;
    const { fixture, field } = validateCardInput(card);
    flow.selectFixture(fixture);
    if (!flow.begin() && flow.isCurrent() && field) root.current?.querySelector<HTMLInputElement>(`[data-card-field="${field}"]`)?.focus();
  }
  // 기능 : 같은 주기 재선택은 입력을 보존하고 다른 주기는 이전 확인 의도를 폐기한다.
  function selectCycle(cycle: BillingCycle) { flow.selectCycle(cycle); }
  const audiences = { starter: "starterAudience", professional: "professionalAudience", business: "businessAudience" } as const;
  const selectedPlan = planChoices.find(plan => plan.id === flow.plan);
  const planStep = flow.step === "plans";
  const isCardError = flow.step === "checkout" && !!flow.error && paymentFixtureError(flow.fixture) === flow.error;
  const validity = isCardError ? validateCardInput(card) : null;
  const invalidField = validity?.field;
  const cardErrorKeys = {
    name: "subscription.cardNameError",
    number: "subscription.cardNumberError",
    expiry: "subscription.cardExpiryError",
    cvc: "subscription.cardCvcError",
  } as const;
  const error = isCardError
    ? invalidField && t({ key: validity?.fixture === "virtual-expired" ? "subscription.errCardExpiry" : cardErrorKeys[invalidField] })
    : flow.error && subscriptionError(flow.error, t);
  // 기능 : 카드 입력의 현재 오류를 해당 입력과 합친다.
  function cardField(field: keyof CardInput) {
    return { "data-card-field": field, "aria-required": true, "aria-invalid": invalidField === field, "aria-describedby": invalidField === field ? "subscription-checkout-error" : undefined };
  }
  return <Dialog className={`subscription-checkout ${planStep ? "" : "checkout-form"}`} title={t({ key: planStep ? "subscription.chooseTitle" : "subscription.checkout" })} onClose={close} canRestoreFocus={flow.entry.isCurrent}>
    <div ref={root} onCompositionStart={composing.start} onCompositionEnd={composing.end} onKeyDown={guardComposition}>
      <div className="subscription-brand"><OneHandBrand/></div>
      {!verification && <SubscriptionLookupStatus flow={flow}/>}
      {planStep ? <>
        <p className="subscription-plan-note">{t({ key: "subscription.starterAvailability" })}</p>
        <div className="subscription-plan-grid" role="group" aria-label={t({ key: "subscription.planGroup" })}>
          {planChoices.map(plan => <button type="button" key={plan.id} data-plan={plan.id} disabled={busy} className="subscription-plan" aria-pressed={flow.plan === plan.id} onClick={() => execute(() => flow.selectPlan(plan.id))}>
            <span className="subscription-plan-heading"><strong>{plan.name}</strong>{flow.plan === plan.id && <Check size={20} aria-hidden="true"/>}</span>
            {plan.id === "professional" && <small className="subscription-recommendation">{t({ key: "subscription.recommended" })}</small>}
            <span className="subscription-audience">{t({ key: `subscription.${audiences[plan.id]}` })}</span>
            <span className="subscription-price">{t({ key: "subscription.perMonth", values: { amount: "$" + plan.monthly } })}</span>
            <b>{plan.id === "starter" ? t({ key: "subscription.starterIncludes" }) : t({ key: "subscription.alsoIncludes", values: { plan: plan.id === "professional" ? "Starter" : "Professional" } })}</b>
            <span className="subscription-benefits">{plan.features.map(feature => <span key={feature}><Check size={16} aria-hidden="true"/>{subscriptionFeature(feature, t)}</span>)}</span>
          </button>)}
        </div>
        {error && <p role="alert" className="subscription-error">{error}</p>}
        <Button className="subscription-choose" data-choose-plan disabled={busy} onClick={() => execute(flow.choose)}>{t({ key: "subscription.choose", values: { plan: selectedPlan?.name ?? "" } })}</Button>
      </> : <div className="subscription-checkout-box">
        <aside className="subscription-total">
          <h3 tabIndex={-1} data-step-heading>{t({ key: "subscription.planDetails", values: { plan: "Starter" } })} <button type="button" className="subscription-text-link" disabled={busy || verification || flow.step === "reload-error"} onClick={() => execute(flow.backToPlans)}>{t({ key: "subscription.change" })}</button></h3>
          <div className="subscription-cycles" role="group" aria-label={t({ key: "subscription.cycleLabel" })}>
            {(["yearly", "monthly"] as const).map(cycle => <button type="button" data-cycle={cycle} key={cycle} disabled={busy || verification || flow.step === "reload-error"} aria-pressed={flow.cycle === cycle} onClick={() => execute(() => selectCycle(cycle))}>
              <b>{t({ key: `subscription.${cycle}` })}</b>
              <strong>{t({ key: "subscription.perMonth", values: { amount: "$" + subscriptionQuote(cycle).monthlyMinor / 100 } })}</strong>
              {cycle === "yearly" && <small>{t({ key: "subscription.savePrice", values: { amount: "$48" } })}</small>}
            </button>)}
          </div>
          <div className="subscription-total-amount"><strong>{t({ key: "subscription.total" })}</strong><strong data-total-minor={quote.totalMinor}>{subscriptionMoney(quote.totalMinor)} {quote.currency}</strong></div>
          <p>{t({ key: flow.cycle === "yearly" ? "subscription.renewYearly" : "subscription.renewMonthly" })}</p>
          <button type="button" className="subscription-text-link" aria-expanded={boundary} onClick={() => execute(() => setBoundary(value => !value))} disabled={busy || verification}>{t({ key: "subscription.promo" })}</button>
          {boundary && <p role="status">{t({ key: "subscription.promoUnavailable" })}</p>}
        </aside>
        <section className="subscription-card-entry" aria-busy={busy}>
          <h3>{t({ key: flow.step === "checkout" || verification ? "subscription.cardDetails" : "subscription.confirm" })}</h3>
          {flow.step === "checkout" || verification ? <>
            <p className="subscription-card-help">{t({ key: "subscription.cardHelp" })}</p>
            <label htmlFor="cardholder-name">{t({ key: "subscription.cardName" })}</label>
            <input {...cardField("name")} id="cardholder-name" autoComplete="off" value={card.name} maxLength={100} disabled={verification || busy} onChange={event => editCard("name", event.target.value)} />
            <div className="subscription-card-fields">
              <label>{t({ key: "subscription.cardNumber" })}<input {...cardField("number")} data-card-number inputMode="numeric" autoComplete="off" maxLength={23} value={card.number} disabled={verification || busy} onChange={event => editCard("number", event.target.value)} /></label>
              <label>{t({ key: "subscription.expiry" })}<input {...cardField("expiry")} id="subscription-expiry" inputMode="numeric" autoComplete="off" maxLength={7} placeholder="MM / YY" value={card.expiry} disabled={verification || busy} onChange={event => editCard("expiry", event.target.value)} /></label>
              <label>{t({ key: "subscription.cvc" })}<input {...cardField("cvc")} id="subscription-cvc" type="password" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="CVC" value={card.cvc} disabled={verification || busy} onChange={event => editCard("cvc", event.target.value)} /></label>
            </div>
            <Button data-subscribe onClick={begin} disabled={verification || busy}>{t({ key: "subscription.continue" })}</Button>
          </> : <>
            <p className="subscription-card-summary" data-subscription-request={flow.intent?.id}>{t({ key: "subscription.cardSummary", values: { lastFour: card.number.replace(/\s/g, "").slice(-4) } })}</p>
            <Button data-confirm-subscription pending={busy} onClick={() => execute(() => { void flow.commit(); })}>{t({ key: flow.step === "saving" ? "subscription.saving" : flow.step === "reloading" ? "subscription.reloading" : flow.step === "reload-error" ? "subscription.retrySaved" : error ? "subscription.retrySave" : "subscription.subscribe" })}</Button>
            {!["reload-error", "reloading"].includes(flow.step) && <button type="button" className="subscription-text-link" disabled={busy} onClick={() => execute(flow.editPayment)}>{t({ key: "subscription.editCard" })}</button>}
          </>}
          {error && !verification && <p id="subscription-checkout-error" role="alert" className="subscription-error">{error}</p>}
        </section>
      </div>}
      {verification && <Dialog className="subscription-verification" title={t({ key: "subscription.verifyTitle" })} onClose={cancelVerification} canRestoreFocus={flow.entry.isCurrent}>
        <SubscriptionLookupStatus flow={flow}/>
        <p>{t({ key: "subscription.verifyHelp" })}</p>
        <label className="subscription-human"><input type="checkbox" data-human checked={flow.checked} disabled={busy} onChange={event => flow.setChecked(event.target.checked)}/>{t({ key: "subscription.human" })}</label>
        {error && <p role="alert" className="subscription-error">{error}</p>}
        <Button data-verify pending={busy} disabled={!flow.checked} onClick={() => execute(() => { void flow.verify(); })}>{t({ key: busy ? "subscription.checking" : error ? "subscription.retryVerify" : "subscription.continue" })}</Button>
      </Dialog>}
    </div>
  </Dialog>;
}
