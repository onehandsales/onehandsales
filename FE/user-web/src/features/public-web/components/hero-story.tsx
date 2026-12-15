import { ArrowDown, ArrowUpRight } from "lucide-react";
import { publicStoryCopy } from "@/lib/i18n/public-story-messages";
import { useLocale } from "@/lib/i18n/use-locale";
import { useHeroStory } from "../hooks/use-hero-story";
import { ProductIllustration } from "./product-illustration";
import "@/styles/public-hero-story.css";

const scenes = [
  { category: "clients", title: "clientTitle", body: "clientBody", art: "clients" },
  { category: "projects", title: "projectTitle", body: "projectBody", art: "work" },
  { category: "invoices", title: "invoiceTitle", body: "invoiceBody", art: "finance" },
] as const;

// 기능 : 스크롤 연출을 건너뛰어 기존 소개·가입 영역으로 이동하고 키보드 초점을 이어 준다.
function skipStory() {
  const target = document.getElementById("onehand-home-intro");
  target?.scrollIntoView({ behavior: "instant", block: "start" });
  target?.focus({ preventScroll: true });
}

// 기능 : 고객에서 청구서까지의 제품 예시를 스크롤 장면과 읽을 수 있는 대체 소개로 제공한다.
export function HeroStory() {
  const { locale, t } = useLocale();
  const copy = publicStoryCopy[locale];
  const root = useHeroStory(copy);
  return <section ref={root} className="hero-story" aria-label="OneHand CRM">
    <div className="hero-story-stage">
      <div className="hero-story-surface">
        <canvas aria-hidden="true"/>
        <div className="hero-story-intro">
          <span>OneHand CRM</span>
          <h1>{t({ key: "publicSite.hero" })}</h1>
        </div>
        <div className="hero-story-scenes">
          {scenes.map((scene, index) => <div className="hero-story-caption" key={scene.category}>
            <span className="hero-story-eyebrow">0{index + 1} <i/> {copy[`story.${scene.category}`]}</span>
            <h2>{copy[`story.${scene.title}`]}</h2>
            <p>{copy[`story.${scene.body}`]}</p>
            <div className="hero-story-static-art"><ProductIllustration kind={scene.art}/></div>
          </div>)}
        </div>
        <div className="hero-story-controls">
          <span className="hero-story-scroll"><ArrowDown size={17} aria-hidden="true"/>{copy["story.scroll"]}</span>
          <span className="hero-story-example">{copy["story.example"]}</span>
          <button type="button" onClick={skipStory}>{copy["story.skip"]}<ArrowUpRight size={16} aria-hidden="true"/></button>
        </div>
        <div className="hero-story-rail" aria-hidden="true"><i/><i/><i/></div>
      </div>
    </div>
  </section>;
}
