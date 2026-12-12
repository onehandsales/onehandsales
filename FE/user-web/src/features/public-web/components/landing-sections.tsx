import { useState } from "react";
import { ArrowRight, CalendarDays, CircleHelp, CreditCard, FileText, Landmark, LayoutList, ReceiptText, UsersRound } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { productGroups } from "../data/public-assets";
import { experiencePanels, financePanels, testimonials } from "../data/landing-content";
import { publicLabel } from "../model/public-label";
import { PublicLink, SignupLink } from "./public-link";

// 기능 : 기존 제품 목적지를 고객·프로젝트·수입과 비용의 세 업무 그룹으로 보여 준다.
export function ProductOverview() {
  const { locale, t } = useLocale();
  const groups = [
    { title: "clients", Icon: UsersRound },
    { title: "work", Icon: LayoutList },
    { title: "finance", Icon: ReceiptText },
  ] as const;
  return <section className="onehand-section public-overview public-wide">
    <header className="onehand-section-heading">
      <h2>{t({ key: "publicSite.productTitle" })}</h2>
      <p>{t({ key: "publicSite.productDescription" })}</p>
    </header>
    <div className="public-product-groups">{productGroups.map((group, index) => {
      const { title, Icon } = groups[index]!;
      return <article key={group.title} className="onehand-public-card">
        <Icon className="onehand-feature-icon" size={24} aria-hidden="true"/>
        <h3>{t({ key: `publicSite.${title}` })}</h3>
        <ul>{group.links.map(link => <li key={link.label}>
          <PublicLink className="public-feature-link" href={link.href}>{publicLabel(link.label, locale)}<ArrowRight size={15} aria-hidden="true"/></PublicLink>
        </li>)}</ul>
      </article>;
    })}</div>
  </section>;
}

// 기능 : 출처를 표시한 참고 후기 원문을 실제 선택 상태와 연결한다.
export function Testimonials() {
  const { t } = useLocale();
  const [selected, setSelected] = useState(2);
  const item = testimonials[selected] ?? testimonials[0]!;
  return <section className="onehand-section public-testimonials public-wide">
    <header className="onehand-section-heading"><h2>{t({ key: "publicSite.archivedReviews" })}</h2><p>{t({ key: "publicSite.archivedQuote" })}</p></header>
    <figure className="onehand-public-card onehand-quote">
      <img className="public-testimonial-photo" src={item.image} alt={item.name} width="56" height="56" loading="lazy"/>
      <figcaption className="public-testimonial-copy" aria-live="polite"><blockquote lang="en">“{item.quote}”</blockquote><p>{item.name}</p></figcaption>
    </figure>
    <div className="public-testimonial-controls" role="group" aria-label={t({ key: "publicSite.selectReview" })}>
      {testimonials.map((person, index) => <button key={person.id} type="button" aria-label={t({ key: "publicSite.reviewName", values: { name: person.name } })}
        aria-pressed={selected === index} onClick={() => setSelected(index)}>{person.name}</button>)}
    </div>
  </section>;
}

// 기능 : 청구·은행 안내·장부의 설명을 전환하고 기존 공개 목적지로 연결한다.
export function FinanceOverview() {
  const { locale, t } = useLocale();
  const [selected, setSelected] = useState(0);
  const panel = financePanels[selected]!;
  const icons = [CreditCard, Landmark, ReceiptText];
  const descriptions = ["financeInvoice", "financeBank", "financeAccounts"] as const;
  const Icon = icons[selected]!;
  const label = publicLabel(panel.title, locale);
  return <section className="onehand-section public-finance public-wide">
    <header className="onehand-section-heading"><h2>{t({ key: "publicSite.financeTitle" })}</h2></header>
    <div className="onehand-public-card onehand-feature-switch">
      <div className="public-finance-options">
        {financePanels.map((item, index) => <article key={item.title}><button type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{publicLabel(item.title, locale)}</button></article>)}
      </div>
      <div className="public-finance-art" aria-label={t({ key: "publicSite.financeIllustration", values: { feature: label } })} aria-live="polite">
        <Icon className="onehand-feature-icon" size={28} aria-hidden="true"/>
        <h3>{label}</h3><p>{t({ key: `publicSite.${descriptions[selected]!}` })}</p>
        <PublicLink href={panel.path} className="public-feature-link">{t({ key: "publicSite.learnMore" })}<ArrowRight size={18} aria-hidden="true"/></PublicLink>
      </div>
    </div>
  </section>;
}

// 기능 : 고객·문서·브랜딩 설명을 선택할 수 있는 읽기 전용 업무 안내로 제공한다.
export function ClientExperience() {
  const [selected, setSelected] = useState(2);
  const { locale, t } = useLocale();
  const labels = ["experienceClients", "experienceDocuments", "experienceBrand"] as const;
  const icons = [UsersRound, FileText, CalendarDays];
  const Icon = icons[selected]!;
  return <section className="onehand-section public-experience public-wide">
    <header className="onehand-section-heading"><h2>{t({ key: "publicSite.experienceTitle" })}</h2></header>
    <div className="onehand-public-card onehand-feature-switch">
      <div className="public-experience-options" role="group" aria-label={t({ key: "publicSite.experienceLabel" })}>
        {experiencePanels.map((item, index) => <button key={item.title} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{publicLabel(item.title, locale)}</button>)}
      </div>
      <div className="public-experience-art" aria-live="polite">
        <Icon className="onehand-feature-icon" size={28} aria-hidden="true"/>
        <h3>{publicLabel(experiencePanels[selected]!.title, locale)}</h3><p>{t({ key: `publicSite.${labels[selected]!}` })}</p>
      </div>
    </div>
  </section>;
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
export function SupportAndTrial() {
  const { locale, t } = useLocale();
  return <section className="onehand-section public-wide onehand-action-grid">
    <article className="public-support onehand-public-card">
      <CircleHelp className="onehand-feature-icon" size={24} aria-hidden="true"/>
      <h2>{t({ key: "publicSite.supportTitle" })}</h2><p>{t({ key: "publicSite.supportDescription" })}</p>
      <div className="onehand-actions">
        <PublicLink className="public-feature-link" href="/support">{publicLabel("Contact us", locale)}</PublicLink>
        <SignupLink className="public-feature-link" source="support-trial">{t({ key: "publicSite.start" })}</SignupLink>
      </div>
    </article>
    <article className="public-trial-banner onehand-public-card">
      <h2>{t({ key: "publicSite.startTitle" })}</h2><p>{t({ key: "publicSite.startDescription" })}</p>
      <SignupLink source="footer-trial">{t({ key: "publicSite.startFree" })}</SignupLink>
    </article>
  </section>;
}
