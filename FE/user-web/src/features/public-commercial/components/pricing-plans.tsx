import { Check } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { useRef } from "react";
import type { MouseEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { publicLabel, usePublicExperience } from "@/features/public-web";
import { createPlanSelection, pricingPlans, readBillingCycle } from "../data/pricing-data";
import type { BillingCycle, PricingPlan } from "../data/pricing-data";
import { subscriptionHandoffPath } from "../data/commercial-data";

// 기능 : URL의 월·연 선택과 플랜 카드를 일치시키고 제출 시점의 선택만 로컬 인계한다.
export function PricingPlans() {
  const { locale, t } = useLocale();
  const [search] = useSearchParams();
  const billing = readBillingCycle(search.get("billing"));
  const { pathname, search: query, hash, state: returnState } = useLocation();
  const { state } = usePreviewEnvironment();
  const { start } = usePublicExperience();
  const navigate = useNavigate();
  const submitted = useRef(false);
  const destination = state.session ? subscriptionHandoffPath : "/signup";
  // 기능 : 주기 선택만 실제 이력에 반영하고 출발 상태·hash·현재 가격 영역의 스크롤을 유지한다.
  function selectBilling(next: BillingCycle) {
    if (next === billing) return;
    const params = new URLSearchParams(search); params.set("billing", next);
    // 이유 : 같은 프레임의 다음 라디오/CTA가 이전 주기를 읽지 않도록 URL 반영을 즉시 완료한다.
    void navigate({ pathname, search: `?${params.toString()}`, hash }, { state: returnState, preventScrollReset: true, flushSync: true });
  }
  // 기능 : 중복 CTA를 막고 선택 snapshot의 인계 화면 전환을 즉시 확정해 재진입에 제출 잠금이 남지 않게 한다.
  function handlePlan(event: MouseEvent<HTMLAnchorElement>, plan: PricingPlan) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (submitted.current) return;
    submitted.current = true;
    const publicIntentId = start(`pricing-${billing}-${plan.id}`, pathname, false,
      { returnTo: pathname + query + hash, returnState, selection: createPlanSelection(plan, billing) });
    void navigate(destination, { state: { publicIntentId }, flushSync: true });
  }
  return <>
    <section className="pricing-heading public-container">
      <h1>{t({ key: "commercialSite.pricing" })}</h1>
      <p>{t({ key: "commercialSite.pricingIntro" })}</p>
      <fieldset id="plans" className="pricing-cycle">
        <legend className="sr-only">{t({ key: "commercialSite.billingCycle" })}</legend>
        <label className={billing === "monthly" ? "is-selected" : ""}>
          <input type="radio" name="billing" value="monthly" checked={billing === "monthly"} onChange={() => selectBilling("monthly")} />
          {t({ key: "commercialSite.monthlyCycle" })}
        </label>
        <label className={billing === "yearly" ? "is-selected" : ""}>
          <input type="radio" name="billing" value="yearly" checked={billing === "yearly"} onChange={() => selectBilling("yearly")} />
          {t({ key: "commercialSite.yearlyCycle" })}
        </label>
      </fieldset>
    </section>
    <section className="public-container pricing-comparison" aria-label={t({ key: "commercialSite.pricingPlans" })}>
      <p className="pricing-reference">{t({ key: "commercialSite.pricingReference" })}</p>
      <div className="pricing-plans">{pricingPlans.map(plan => {
        const selection = createPlanSelection(plan, billing);
        const action = t({ key: "commercialSite.choosePlan", values: { plan: plan.name } });
        return <article key={plan.id} className="pricing-plan" aria-labelledby={`plan-${plan.id}`}>
          <div className="pricing-plan-summary">
            <h2 id={`plan-${plan.id}`}>{plan.name}</h2>
            <p className="pricing-description">{t({ key: `commercialSite.${plan.id}` })}</p>
            <div aria-live="polite" className="pricing-total">
              <p className="pricing-amount">{t({ key: "commercialSite.monthlyPrice", values: { amount: `$${selection.displayedMonthlyAmount}` } })}</p>
              {selection.derivedAnnualSubtotal !== null && <><p>{t({ key: "commercialSite.annualized" })}</p>
                <p>{t({ key: "commercialSite.yearlyTotal", values: { amount: `$${selection.derivedAnnualSubtotal}` } })}</p></>}
            </div>
            <Link to={destination} onClick={event => handlePlan(event, plan)} className="public-button">{action}</Link>
          </div>
          <ul className="pricing-features">{plan.features.map((feature, index) => <li key={feature}>
            <Check size={16} aria-hidden="true"/>
            <span className={index === 0 && plan.id !== "starter" ? "pricing-included" : undefined}>
              {publicLabel(feature, locale)}{plan.featureNotes?.[feature] && <> <span className="pricing-feature-note">{publicLabel(plan.featureNotes[feature], locale)}</span></>}
            </span>
          </li>)}</ul>
          <Link to={destination} onClick={event => handlePlan(event, plan)} className="public-button pricing-bottom-cta">{action}</Link>
        </article>;
      })}</div>
    </section>
  </>;
}
