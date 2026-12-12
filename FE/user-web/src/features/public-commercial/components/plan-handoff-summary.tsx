import type { PublicPlanSelection } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";

// 기능 : 공개 선택의 표시 요금과 계산상 소계를 실제 청구 결과와 구분한다.
export function PlanHandoffSummary({ selection }: { selection: PublicPlanSelection }) {
  const { t } = useLocale();
  const yearly = selection.billing === "yearly";
  return <div className="plan-handoff-summary">
    <dl>
      <dt>{t({ key: "commercialSite.selectedPlan" })}</dt><dd>{selection.planName}</dd>
      <dt>{t({ key: "commercialSite.billingCycle" })}</dt>
      <dd>{t({ key: yearly ? "commercialSite.yearlyCycle" : "commercialSite.monthlyCycle" })}</dd>
      <dt>{t({ key: "commercialSite.displayedPrice" })}</dt>
      <dd>{t({ key: "commercialSite.monthlyPrice", values: { amount: `$${selection.displayedMonthlyAmount}` } })}{yearly && <> · {t({ key: "commercialSite.annualized" })}</>}</dd>
      {selection.derivedAnnualSubtotal !== null && <>
        <dt>{t({ key: "commercialSite.calculatedSubtotal" })}</dt>
        <dd>{t({ key: "commercialSite.yearlyTotal", values: { amount: `$${selection.derivedAnnualSubtotal}` } })}</dd>
      </>}
    </dl>
    <p>{t({ key: "commercialSite.reviewSelection" })}</p>
  </div>;
}
