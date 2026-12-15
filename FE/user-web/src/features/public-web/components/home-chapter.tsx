import type { ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { publicStoryCopy } from "@/lib/i18n/public-story-messages";
import { useHomeChapter } from "../hooks/use-home-chapter";
import type { HomeChapterVisual } from "../model/paint-home-chapter";
import { ProductIllustration } from "./product-illustration";
import "@/styles/public-home-story.css";

// 기능 : 홈의 각 업무 소개를 실제 조작 가능한 내용과 스크롤 제품 그림으로 함께 제공한다.
export function HomeChapter({ id, visual, number, next, children, className = "" }: { id: string; visual: HomeChapterVisual; number: string; next?: string; children: ReactNode; className?: string }) {
  const { locale } = useLocale();
  const copy = publicStoryCopy[locale];
  const root = useHomeChapter(visual, copy);
  const kind = visual === "welcome" ? "clients" : visual === "reviews" || visual === "start" ? "branding" : visual;
  // 기능 : 다음 구간의 시작과 초점으로 이동하되 URL·폼·선택 상태는 유지한다.
  function goNext() {
    const target = next ? document.getElementById(next) : null;
    target?.scrollIntoView({ behavior: "instant", block: "start" }); target?.focus({ preventScroll: true });
  }
  return <section ref={root} id={id} tabIndex={-1} className={`home-chapter is-${visual} ${className}`}>
    <div className="home-chapter-stage"><div className="home-chapter-surface">
      <canvas aria-hidden="true"/>
      <div className="home-chapter-content">{children}</div>
      <div className="home-chapter-visual" aria-hidden="true"><ProductIllustration kind={kind}/></div>
      <div className="home-chapter-bottom">
        <span className="home-chapter-number">{number}<i/>08</span>
        <span>{visual === "reviews" || visual === "start" ? "OneHand CRM" : copy["story.example"]}</span>
        {next && <button type="button" onClick={goNext}>{copy["story.next"]}<ArrowDown size={16} aria-hidden="true"/></button>}
      </div>
    </div></div>
  </section>;
}
