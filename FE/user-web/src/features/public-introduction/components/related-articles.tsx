import { useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { usePublicOrigin } from "@/features/public-web";
import articles from "../data/related-articles.json";

// 기능 : 관련 글과 미수록 둘째 페이지를 탐색하며 기존 query·hash·이력 상태를 보존한다.
export function RelatedArticles() {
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
    <h2 ref={heading} tabIndex={-1}>More Small businesses content</h2>
    {secondPage ? <div className="intro-content-unavailable"><p>No additional articles are available.</p><p>Return to the first page to read related articles.</p></div>
      : <div className="intro-article-grid">{articles.map(article => <article key={article.id}>
        <Link to={article.path} state={{ articleOrigin: origin }}><img className="intro-article-image" src={article.image} alt="" /><p className="intro-article-category">{article.category}</p><h3>{article.title}</h3></Link>
        {article.author && <p className="intro-article-author">{article.portrait && <img src={article.portrait} alt="" />}{article.author}</p>}
      </article>)}</div>}
    <nav className="intro-pagination" aria-label="Related content pages">
      <Link className="public-button" to={{ search: `?${nextParams.toString()}`, hash: location.hash || "#related-content" }} state={location.state}>{secondPage ? "Previous ‹" : "Next ›"}</Link>
      <p aria-live="polite">{secondPage ? "2" : "1"} / 2</p>
    </nav>
  </section>;
}
