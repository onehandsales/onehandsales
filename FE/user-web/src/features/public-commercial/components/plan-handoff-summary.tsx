import type { PublicPlanSelection } from "@/features/public-web";

// 기능 : 공개 가격 선택의 의미와 계산상 소계를 실제 청구 결과와 구분해 인계 경계에 표시한다.
export function PlanHandoffSummary({ selection }: { selection: PublicPlanSelection }) {
  return <div className="plan-handoff-summary">
    <dl><dt>Selected plan</dt><dd>{selection.planName}</dd>
      <dt>Billing cycle</dt><dd>{selection.billing === "yearly" ? "Yearly" : "Monthly"}</dd>
      <dt>Displayed price</dt><dd>${selection.displayedMonthlyAmount} USD / month · {selection.amountMeaning === "annual-monthly-equivalent" ? "Monthly equivalent with annual billing" : "Monthly billing"}</dd>

      {selection.derivedAnnualSubtotal !== null && <><dt>Calculated annual subtotal</dt><dd>${selection.derivedAnnualSubtotal} USD per year, before tax.</dd></>}
    </dl><p>Review your plan and billing cycle before continuing.</p>
  </div>;
}
