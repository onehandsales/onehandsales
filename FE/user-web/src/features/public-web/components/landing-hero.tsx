import { ArrowRight } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { publicAssets } from "../data/public-assets";
import { publicLabel } from "../model/public-label";
import { PublicLink } from "./public-link";
import { SignupForm } from "./signup-form";
import { HeroStory } from "./hero-story";
import { HomeChapter } from "./home-chapter";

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

// 기능 : 스크롤 제품 소개에 이어 기존 이메일 가입과 제품 탐색을 제공한다.
export function LandingHero() {
  const { t } = useLocale();
  return <section className="onehand-landing-hero">
    <HeroStory/>
    <HomeChapter id="onehand-home-intro" visual="welcome" number="01" next="home-clients">
        <span className="home-chapter-kicker">OneHand CRM</span>
        <h2 className="home-intro-heading">{t({ key: "publicSite.heroDescription" })}</h2>
        <div className="onehand-hero-entry">
          <SignupForm/>
          <PublicLink href="/crm" className="public-feature-link">
            {t({ key: "publicSite.preview" })}<ArrowRight size={18} aria-hidden="true"/>
          </PublicLink>
        </div>
        <PublicAudiences/>
    </HomeChapter>
  </section>;
}
