import { useLocale } from "@/lib/i18n/use-locale";
import content from "../data/company-content.json";
import { CompanyCards } from "./company-cards";
import { CompanyOutboundLink } from "./company-outbound";

// 기능 : 기존 제휴 자료의 비율과 표를 출처와 함께 읽고 로컬 신청 안내로 이동한다.
export function AffiliateContent() {
  const { t } = useLocale();
  const apply = t({ key: "commercialSite.affiliateApply" });
  return <div className="affiliate-content public-container">
    <section className="affiliate-hero company-heading">
      <h1>{t({ key: "commercialSite.affiliate" })}</h1>
      <p>{t({ key: "commercialSite.affiliateIntro" })}</p>
      <CompanyOutboundLink id="affiliate-application" className="public-button">{apply}</CompanyOutboundLink>
    </section>
    <section className="affiliate-steps">
      <h2>{t({ key: "commercialSite.affiliateSteps" })}</h2>
      <div className="affiliate-steps-grid">
        <div>
          <CompanyCards cards={content.affiliate.steps}/>
          <CompanyOutboundLink id="affiliate-application" className="public-feature-link">{apply}</CompanyOutboundLink>
        </div>
        <img className="affiliate-reference-art" src="/bonsai-company/affiliate-illustration.png" alt={t({ key: "commercialSite.affiliateImage" })} loading="lazy"/>
      </div>
    </section>
    <section className="affiliate-benefits">
      <h2>{t({ key: "commercialSite.affiliateBenefits" })}</h2>
      <CompanyCards cards={content.affiliate.cards}/>
    </section>
    <section className="affiliate-join">
      <h2>{t({ key: "commercialSite.affiliateNext" })}</h2>
      <div className="company-actions">
        <CompanyOutboundLink id="affiliate-application" className="public-button">{apply}</CompanyOutboundLink>
        <CompanyOutboundLink id="affiliate-contact" className="public-feature-link">{t({ key: "commercialSite.affiliateContact" })}</CompanyOutboundLink>
      </div>
    </section>
  </div>;
}
