import { ArrowRight, CalendarDays, FileText, UsersRound } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { publicAssets } from "../data/public-assets";
import { publicLabel } from "../model/public-label";
import { PublicLink } from "./public-link";
import { SignupForm } from "./signup-form";

// 기능 : 참조 자료의 평점 표시와 자료 출처를 함께 제공한다.
export function ReviewRating({ compact = false }: { compact?: boolean }) {
  const { t } = useLocale();
  return <div className={`public-rating ${compact ? "is-compact" : ""}`}>
    <img src={publicAssets.stars} alt={t({ key: "publicSite.ratingAlt" })}/>
    <span>{t({ key: "publicSite.ratingSource" })}</span>
    <img src={publicAssets.reviewBrands} alt={t({ key: "publicSite.ratingPlatforms" })}/>
  </div>;
}

// 기능 : 작업공간 소개와 기존 고객군별 목적지를 현재 언어로 연결한다.
export function PublicAudiences() {
  const { locale, t } = useLocale();
  return <nav className="public-audiences public-wide" aria-label={t({ key: "publicSite.businessTypes" })}>
    <PublicLink href="/software/small-businesses">{publicLabel("Small businesses", locale)}</PublicLink>
    <PublicLink href="/software/agencies">{publicLabel("Agencies", locale)}</PublicLink>
    <PublicLink href="/software/freelancing">{publicLabel("Freelancers", locale)}</PublicLink>
  </nav>;
}

// 기능 : OneHand CRM의 실제 업무 범위를 소개하고 이메일 초안을 가입에 전달한다.
export function LandingHero() {
  const { locale, t } = useLocale();
  return <section className="onehand-landing-hero">
    <div className="public-wide onehand-hero-grid">
      <div className="onehand-hero-copy">
        <h1>{t({ key: "publicSite.hero" })}</h1>
        <p>{t({ key: "publicSite.heroDescription" })}</p>
        <SignupForm/>
        <PublicLink href="/crm" className="public-feature-link">
          {t({ key: "publicSite.preview" })}<ArrowRight size={18} aria-hidden="true"/>
        </PublicLink>
      </div>
      <div className="onehand-hero-visual">
        <img src="/brand/onehand-workspace.webp" width="1320" height="880" alt={t({ key: "publicSite.heroPhoto" })} fetchPriority="high"/>
        <div className="onehand-hero-topics">
          <span><UsersRound size={18} aria-hidden="true"/>{publicLabel("Client Management", locale)}</span>
          <span><CalendarDays size={18} aria-hidden="true"/>{publicLabel("Project Management", locale)}</span>
          <span><FileText size={18} aria-hidden="true"/>{publicLabel("Invoicing", locale)}</span>
        </div>
      </div>
    </div>
    <PublicAudiences/>
  </section>;
}
