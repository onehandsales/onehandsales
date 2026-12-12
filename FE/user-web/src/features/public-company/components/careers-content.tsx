import { useLocale } from "@/lib/i18n/use-locale";
import content from "../data/company-content.json";
import { CompanyCards } from "./company-cards";
import { CompanyOutboundLink } from "./company-outbound";

// 기능 : 채용 자료의 소개·혜택·가치와 원래 공고 주소 안내를 연결한다.
export function CareersContent() {
  const { t } = useLocale();
  return <div className="careers-content public-container">
    <section className="careers-gallery">
      <div className="careers-copy company-heading">
        <h1>{t({ key: "commercialSite.careers" })}</h1>
        <p>{t({ key: "commercialSite.careersIntro" })}</p>
        <CompanyOutboundLink id="careers" className="public-button">{t({ key: "commercialSite.careersOpen" })}</CompanyOutboundLink>
      </div>
      <div className="careers-photos">
        {content.careers.photos.slice(0, 4).map(src => <img key={src} src={src} alt="" loading="lazy"/>)}
      </div>
    </section>
    <section id="benefits" className="careers-benefits">
      <h2>{t({ key: "commercialSite.benefits" })}</h2>
      <CompanyCards cards={content.careers.cards.slice(0, 6)}/>
    </section>
    <img className="careers-group" src={content.careers.groups[0]} alt={t({ key: "commercialSite.teamPhoto" })} loading="lazy"/>
    <section id="values" className="careers-values">
      <h2>{t({ key: "commercialSite.values" })}</h2>
      <CompanyCards cards={content.careers.cards.slice(6)}/>
    </section>
    <img className="careers-group is-outdoor" src={content.careers.groups[1]} alt={t({ key: "commercialSite.teamPhoto" })} loading="lazy"/>
    <details className="careers-more-photos">
      <summary>{t({ key: "commercialSite.morePhotos" })}</summary>
      <div className="careers-photos">
        {content.careers.photos.slice(4).map(src => <img key={src} src={src} alt={t({ key: "commercialSite.teamPhoto" })} loading="lazy"/>)}
      </div>
    </details>
  </div>;
}
