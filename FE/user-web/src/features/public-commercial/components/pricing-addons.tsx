import { PublicLink } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";

// 기능 : 참고 카탈로그의 추가 상품과 세금 소개 목적지를 표시한다.
export function PricingAddons() {
  const { t } = useLocale();
  const amount = t({ key: "commercialSite.monthlyPrice", values: { amount: "$10" } });
  return <section className="pricing-addons public-container">
    <h2>{t({ key: "commercialSite.addons" })}</h2>
    <div className="pricing-addon-grid">
      <article><h3>{t({ key: "commercialSite.teamSeat" })}</h3>
        <p>{t({ key: "commercialSite.seatDescription" })}</p><strong>{amount}</strong></article>
      <article><h3>{t({ key: "commercialSite.tax" })}</h3>
        <p>{t({ key: "commercialSite.taxDescription" })}</p><strong>{amount}</strong>
        <PublicLink className="public-text-link" href="/taxes">{t({ key: "publicSite.learnMore" })}</PublicLink></article>
    </div>
  </section>;
}
