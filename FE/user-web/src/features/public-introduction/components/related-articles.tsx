import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { publicLabel, usePublicOrigin } from "@/features/public-web";
import articles from "../data/related-articles.json";

// 기능 : 관련 글과 미수록 둘째 페이지를 탐색하며 기존 query·hash·이력 상태를 보존한다.
export function RelatedArticles() {
  const { locale, t } = useLocale();
  const origin = usePublicOrigin();
  const location = useLocation();
  const [params] = useSearchParams();
  const secondPage = params.get("contentPage") === "2";
  const nextParams = new URLSearchParams(params);
  nextParams.set("contentPage", secondPage ? "1" : "2");
  const heading = useRef<HTMLHeadingElement>(null);
  // 기능 : 목록 페이지 이동에서 제목을 읽고 직접 URL 진입에서도 해당 영역을 찾게 한다.
  useEffect(function focusRequestedPage() {
    if (params.has("contentPage")) heading.current?.focus({ preventScroll: true });
  }, [params]);
  return <section className="intro-articles public-container" id="related-content">
    <h2 ref={heading} tabIndex={-1}>{t({ key: "publicSite.relatedArticles" })}</h2>
    {secondPage ? <div className="intro-content-unavailable"><p>{t({ key: "publicSite.unavailableArticles" })}</p><p>{t({ key: "publicSite.returnArticles" })}</p></div>
      : <div className="intro-article-grid">{articles.map(article => <article key={article.id}>
        <Link to={article.path} state={{ articleOrigin: origin }}><img className="intro-article-image" src={article.image} alt="" /><p className="intro-article-category">{publicLabel(article.category, locale)}</p><h3>{publicLabel(article.title, locale)}</h3></Link>
        {article.author && <p className="intro-article-author">{article.portrait && <img src={article.portrait} alt="" />}{article.author}</p>}
      </article>)}</div>}
    <nav className="intro-pagination" aria-label={t({ key: "publicSite.articlePages" })}>
      <Link className="public-button" to={{ search: `?${nextParams.toString()}`, hash: location.hash || "#related-content" }} state={location.state}>{t({ key: secondPage ? "publicSite.previous" : "publicSite.next" })}</Link>
      <p aria-live="polite">{secondPage ? "2" : "1"} / 2</p>
    </nav>
  </section>;
}
