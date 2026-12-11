import { ArrowUpRight } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";

// 기능 : 계정 진입의 브랜드 소개를 입력 영역과 구분하고 세 언어로 표시한다.
export function EntryIntro() {
  const { t } = useLocale();
  return <section className="entry-intro" aria-labelledby="entry-intro-title">
    <p className="entry-eyebrow">{t({ key: "entry.eyebrow" })}</p>
    <h2 id="entry-intro-title">{t({ key: "entry.headline" })}</h2>
    <p className="entry-intro-description">{t({ key: "entry.description" })}</p>
    <ol className="entry-journey">{(["entry.customer", "entry.project", "entry.invoice"] as const).map((key, index) => <li key={key}><span className="entry-journey-number">0{index + 1}</span><span>{t({ key })}</span><ArrowUpRight size={18} aria-hidden="true" /></li>)}</ol>
  </section>;
}
