import { ArrowRight, CircleCheck } from "lucide-react";
import { PublicLink, SignupLink, publicLabel } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";
import type { IntroductionContent } from "../data/introduction-data";
import { featureCopy, introBanners, introTiles } from "../data/introduction-copy";

// 기능 : 해당 고객군이 사용할 수 있는 업무 기능과 가입 진입을 제공한다.
export function IntroductionOverview({ page }: { page: IntroductionContent }) {
  const { locale, t } = useLocale();
  const features = [...new Map(page.features.map(feature => [feature.title, feature])).values()];
  return <section className="onehand-section public-wide">
    <header className="onehand-section-heading"><h2>{t({ key: "publicSite.included" })}</h2></header>
    <div className="onehand-intro-group">{features.map(feature =>
      <article className="onehand-public-card" key={feature.title}><CircleCheck className="onehand-feature-icon" size={22} aria-hidden="true"/>
        <h3>{publicLabel(feature.title, locale)}</h3><p>{featureCopy[feature.title]?.[locale]}</p></article>
    )}</div>
    {page.id !== "crm" && <SignupLink className="public-feature-link" source={`${page.id}-overview`}>{t({ key: "publicSite.startFree" })}<ArrowRight size={17} aria-hidden="true"/></SignupLink>}
  </section>;
}

// 기능 : 출처를 표시한 인용문과 원래 작성자를 짧은 참고 영역으로 보여 준다.
export function IntroductionTestimonial({ page }: { page: IntroductionContent }) {
  const { t } = useLocale();
  const paragraphs = page.testimonial.paragraphs;
  return <section className="onehand-section public-wide">
    <header className="onehand-section-heading"><h2>{t({ key: "publicSite.archivedReviews" })}</h2><p>{t({ key: "publicSite.archivedQuote" })}</p></header>
    <figure className="onehand-public-card onehand-quote">
      <img src={page.testimonial.image} alt="" width="56" height="56" loading="lazy"/>
      <figcaption><blockquote lang="en">{paragraphs.slice(0, -1).map(paragraph => <p key={paragraph}>{paragraph}</p>)}</blockquote><p lang="en">{paragraphs.at(-1)}</p></figcaption>
    </figure>
  </section>;
}

// 기능 : 고객군별 대표 업무와 기존 가입 출처를 같은 순서로 연결한다.
export function IntroductionBanners({ page }: { page: IntroductionContent }) {
  const { locale, t } = useLocale();
  return <section className="onehand-section public-wide">
    <header className="onehand-section-heading"><h2>{t({ key: "publicSite.workflows" })}</h2></header>
    <div className="onehand-workflow-rows">{introBanners[page.id].map(({ title, body }, index) =>
      <article key={title.en}><div><h3>{title[locale]}</h3><p>{body[locale]}</p></div>
        <SignupLink className="public-feature-link" source={`${page.id}-feature-${index}`}>{t({ key: "publicSite.start" })}<ArrowRight size={18} aria-hidden="true"/></SignupLink>
      </article>
    )}</div>
  </section>;
}

// 기능 : 기존 관련 기능 또는 가입 경로를 카드로 표시한다.
export function IntroductionTiles({ page }: { page: IntroductionContent }) {
  const { locale, t } = useLocale();
  return <section className="onehand-section public-wide">
    <header className="onehand-section-heading"><h2>{t({ key: "publicSite.relatedFeatures" })}</h2></header>
    <div className="onehand-action-grid">{introTiles[page.id].map(({ title, body }, index) =>
      <article key={title.en} className="onehand-public-card"><h3>{title[locale]}</h3><p>{body[locale]}</p>
        {page.id === "crm" ? <PublicLink href={page.tiles[index]!.href} className="public-feature-link">{t({ key: "publicSite.viewMore" })}<ArrowRight size={18} aria-hidden="true"/></PublicLink>
          : <SignupLink className="public-feature-link" source={`${page.id}-tile-${index}`}>{t({ key: "publicSite.start" })}<ArrowRight size={18} aria-hidden="true"/></SignupLink>}
      </article>
    )}</div>
  </section>;
}
