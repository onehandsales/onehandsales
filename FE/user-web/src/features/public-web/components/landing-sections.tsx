import { useState } from "react";
import { ArrowRight, CircleHelp } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { productGroups } from "../data/public-assets";
import { experiencePanels, financePanels, testimonials } from "../data/landing-content";
import { publicLabel } from "../model/public-label";
import { PublicLink, SignupLink } from "./public-link";
import { HomeChapter } from "./home-chapter";

// 기능 : 기존 모든 제품 목적지를 고객·업무·비용의 세 스크롤 장면으로 연결한다.
export function ProductOverview() {
  const { locale, t } = useLocale();
  const groups = [
    { title: "clients", id: "home-clients", next: "home-work", description: "productDescription" },
    { title: "work", id: "home-work", next: "home-finance-links", description: "productDescription" },
    { title: "finance", id: "home-finance-links", next: "home-documents", description: "financeInvoice" },
  ] as const;
  return <div className="public-overview public-product-groups">{productGroups.map((group, index) => {
      const { title, id, next, description } = groups[index]!;
      return <HomeChapter key={group.title} id={id} next={next} visual={title} number={`0${index + 2}`}>
        <span className="home-chapter-kicker">{t({ key: `publicSite.${title}` })}</span>
        <h2>{t({ key: index === 0 ? "publicSite.productTitle" : `publicSite.${title}` })}</h2>
        <p>{t({ key: `publicSite.${description}` })}</p>
        <ul>{group.links.map(link => <li key={link.label}>
          <PublicLink className="public-feature-link" href={link.href}>{publicLabel(link.label, locale)}<ArrowRight size={15} aria-hidden="true"/></PublicLink>
        </li>)}</ul>
      </HomeChapter>;
    })}</div>;
}

// 기능 : 출처를 표시한 참고 후기 원문을 실제 선택 상태와 연결한다.
export function Testimonials() {
  const { t } = useLocale();
  const [selected, setSelected] = useState(2);
  const item = testimonials[selected] ?? testimonials[0]!;
  return <HomeChapter id="home-reviews" visual="reviews" number="07" next="home-start" className="public-testimonials">
    <span className="home-chapter-kicker">{t({ key: "publicSite.archivedQuote" })}</span>
    <h2>{t({ key: "publicSite.archivedReviews" })}</h2>
    <figure className="onehand-public-card onehand-quote">
      <img className="public-testimonial-photo" src={item.image} alt={item.name} width="56" height="56" loading="lazy"/>
      <figcaption className="public-testimonial-copy" aria-live="polite"><blockquote lang="en">“{item.quote}”</blockquote><p>{item.name}</p></figcaption>
    </figure>
    <div className="public-testimonial-controls" role="group" aria-label={t({ key: "publicSite.selectReview" })}>
      {testimonials.map((person, index) => <button key={person.id} type="button" aria-label={t({ key: "publicSite.reviewName", values: { name: person.name } })}
        aria-pressed={selected === index} onClick={() => setSelected(index)}>{person.name}</button>)}
    </div>
    <ReviewHighlights/>
  </HomeChapter>;
}

// 기능 : 청구·은행 안내·장부의 설명을 전환하고 기존 공개 목적지로 연결한다.
export function FinanceOverview() {
  const { locale, t } = useLocale();
  const [selected, setSelected] = useState(0);
  const panel = financePanels[selected]!;
  const descriptions = ["financeInvoice", "financeBank", "financeAccounts"] as const;
  const label = publicLabel(panel.title, locale);
  return <HomeChapter id="home-invoicing" visual={selected === 1 ? "banking" : selected === 2 ? "accounting" : "finance"} number="06" next="home-reviews" className="public-finance">
      <span className="home-chapter-kicker">{t({ key: "publicSite.finance" })}</span>
      <h2>{t({ key: "publicSite.financeTitle" })}</h2>
      <div className="public-finance-options">
        {financePanels.map((item, index) => <article key={item.title}><button type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{publicLabel(item.title, locale)}</button></article>)}
      </div>
      <div className="public-finance-art" aria-label={t({ key: "publicSite.financeIllustration", values: { feature: label } })} aria-live="polite">
        <h3>{label}</h3><p>{t({ key: `publicSite.${descriptions[selected]!}` })}</p>
        <PublicLink href={panel.path} className="public-feature-link">{t({ key: "publicSite.learnMore" })}<ArrowRight size={18} aria-hidden="true"/></PublicLink>
      </div>
  </HomeChapter>;
}

// 기능 : 고객·문서·브랜딩 설명을 선택할 수 있는 읽기 전용 업무 안내로 제공한다.
export function ClientExperience() {
  const [selected, setSelected] = useState(2);
  const { locale, t } = useLocale();
  const labels = ["experienceClients", "experienceDocuments", "experienceBrand"] as const;
  return <HomeChapter id="home-documents" visual={selected === 1 ? "documents" : selected === 2 ? "branding" : "clients"} number="05" next="home-invoicing" className="public-experience">
      <span className="home-chapter-kicker">{publicLabel("Doc templates", locale)}</span>
      <h2>{t({ key: "publicSite.experienceTitle" })}</h2>
      <div className="public-experience-options" role="group" aria-label={t({ key: "publicSite.experienceLabel" })}>
        {experiencePanels.map((item, index) => <button key={item.title} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{publicLabel(item.title, locale)}</button>)}
      </div>
      <div className="public-experience-art" aria-live="polite">
        <h3>{publicLabel(experiencePanels[selected]!.title, locale)}</h3><p>{t({ key: `publicSite.${labels[selected]!}` })}</p>
      </div>
  </HomeChapter>;
}

// 기능 : 전체 참고 후기와 출처를 후기 페이지에서 탐색할 수 있게 한다.
export function ReviewHighlights() {
  const { locale, t } = useLocale();
  return <section className="public-reviews public-wide onehand-inline-section">
    <p>{t({ key: "publicSite.reviewsDescription" })}</p>
    <PublicLink className="public-feature-link" href="/reviews">{publicLabel("Reviews", locale)}<ArrowRight size={18} aria-hidden="true"/></PublicLink>
  </section>;
}

// 기능 : 도움말과 문의, 기존 가입 진입을 공개 페이지 하단에서 연결한다.
export function SupportAndTrial({ story = false }: { story?: boolean }) {
  const { locale, t } = useLocale();
  const support = <article className="public-support onehand-public-card">
      <CircleHelp className="onehand-feature-icon" size={24} aria-hidden="true"/>
      <h2>{t({ key: "publicSite.supportTitle" })}</h2><p>{t({ key: "publicSite.supportDescription" })}</p>
      <div className="onehand-actions">
        <PublicLink className="public-feature-link" href="/support">{publicLabel("Contact us", locale)}</PublicLink>
        <SignupLink className="public-feature-link" source="support-trial">{t({ key: "publicSite.start" })}</SignupLink>
      </div>
    </article>;
  const trial = <article className="public-trial-banner onehand-public-card">
      <h2>{t({ key: "publicSite.startTitle" })}</h2><p>{t({ key: "publicSite.startDescription" })}</p>
      <SignupLink source="footer-trial">{t({ key: "publicSite.startFree" })}</SignupLink>
    </article>;
  return story ? <HomeChapter id="home-start" visual="start" number="08">{trial}{support}</HomeChapter>
    : <section className="onehand-section public-wide onehand-action-grid">{support}{trial}</section>;
}
