import { useLocale } from "@/lib/i18n/use-locale";
import { articleCategory, articleCopy } from "../data/article-copy";
import { ArticleLink } from "./article-links";
import { blogCategories } from "../data/article-catalog";
import type { BlogArticle } from "../data/article-catalog";
import { useBlogSearch } from "../hooks/use-blog-search";

// 기능 : 목록·추천에서 같은 기사 ID와 출발 이력으로 상세를 연다.
export function ArticleCard({ article }: { article: BlogArticle }) {
  const { locale } = useLocale();
  article = articleCopy(article, locale);
  return <article className="blog-card"><ArticleLink to={article.path}>
    <img className="blog-card-image" src={article.image} alt="" width="310" height="180" /><p className="blog-card-category">{article.category}</p><h2>{article.title}</h2></ArticleLink>
    {article.summary && <p className="blog-card-summary">{article.summary}</p>}
    {article.author && <p className="blog-card-author">{article.portrait && <img src={article.portrait} alt="" width="30" height="30" />}{article.author}</p>}</article>;
}

// 기능 : 공개 글 검색·분류·페이지·재시도와 자료 부재 상태를 연결한다.
export function BlogList() {
  const { locale, t } = useLocale();
  const search = useBlogSearch();
  const data = search.result.data;
  return <><section className="blog-hero public-container"><h1>{t({ key: "resources.blog" })}</h1><p>{t({ key: "resources.blogIntro" })}</p></section>
    <section className="blog-list" aria-label={t({ key: "resources.articles" })}>
      <label className="sr-only" htmlFor="blog-search">{t({ key: "resources.searchArticles" })}</label>
      <input className="blog-search" id="blog-search" type="search" placeholder={t({ key: "resources.searchArticles" })} maxLength={256} value={search.draft} onChange={event => search.setDraft(event.currentTarget.value)} onCompositionStart={() => search.setComposing(true)} onCompositionEnd={() => search.setComposing(false)} />
      <nav className="blog-categories" aria-label={t({ key: "resources.categories" })}>{blogCategories.map(category => <button key={category} type="button" aria-pressed={search.category === category} onClick={() => search.selectCategory(category)}>{articleCategory(category, locale)}</button>)}</nav>
      <div className="blog-results" aria-busy={search.result.isFetching}>
        {search.result.isPending ? <p className="blog-status" role="status">{t({ key: "resources.loading" })}</p> : search.result.isError ? <div className="blog-status" role="alert"><p>{t({ key: "resources.loadError" })}</p><button className="public-button" type="button" onClick={() => void search.result.refetch()}>{t({ key: "common.retry" })}</button></div>
          : data && <>{data.items.length ? <div className="blog-grid">{data.items.map(article => <ArticleCard key={article.id} article={article} />)}</div> : <div className="blog-status" role="status"><h2>{t({ key: data.categoryEmpty ? "resources.emptyCategory" : "resources.noMatch" })}</h2><p>{t({ key: data.categoryEmpty ? "resources.emptyCategoryNote" : "resources.noMatchNote" })}</p>{search.draft && <button className="public-button" type="button" onClick={search.clearSearch}>{t({ key: "resources.clear" })}</button>}</div>}
          <nav className="blog-pagination" aria-label={t({ key: "resources.pages" })}>{data.page > 1 && <button type="button" onClick={() => search.selectPage(data.page - 1)}>{t({ key: "resources.previous" })}</button>}<span aria-live="polite">{data.page} / {data.pages}</span>{data.page < data.pages && <button type="button" onClick={() => search.selectPage(data.page + 1)}>{t({ key: "resources.next" })}</button>}</nav></>}
      </div>
    </section></>;
}
