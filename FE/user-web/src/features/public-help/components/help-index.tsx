import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import { findHelpArticle, helpArticlePath, helpCollections, helpPopularIds } from "../data/help-catalog";
import { helpArticleTitle, helpCollectionCopy } from "../data/help-copy";
import { useHelpSearch } from "../hooks/use-help-search";
import { useHelpOriginState } from "../hooks/use-help-origin-state";

// 기능 : 도움말 주제와 검색 상태를 구분하고 실제 기사 ID로 연결한다.
export function HelpIndex() {
  const { locale, t } = useLocale();
  const search = useHelpSearch();
  const location = useLocation();
  const englishParams = new URLSearchParams(location.search);
  englishParams.delete("lang");
  const articleState = useHelpOriginState();
  const collection = helpCollections.find(item => item.id === search.collectionId);
  const copy = collection && helpCollectionCopy(collection, locale);
  const collectionName = copy?.name ?? t({ key: search.collectionId === "2521928" ? "resources.businessPlan" : "resources.unknownCollection" });
  const home = !search.query && !search.collectionId;
  const StateHeading = home ? "h2" : "h1";
  const available = search.result.data ?? [];
  return <div className="help-container help-index" aria-busy={search.result.isLoading}>
    {search.locale !== "en" ? <section><h1>{t({ key: "resources.langUnavailable" })}</h1><p>{t({ key: "resources.langExplanation" })}</p>
      <Link to={{ pathname: location.pathname, search: englishParams.toString(), hash: location.hash }} state={location.state} preventScrollReset>{t({ key: "resources.langAction" })}</Link></section>
      : search.result.isLoading ? <p role="status">{t({ key: "resources.helpLoading" })}</p>
      : search.result.isError ? <section role="alert"><StateHeading>{t({ key: "resources.helpError" })}</StateHeading><button type="button" className="public-button" onClick={() => void search.result.refetch()}>{t({ key: "common.retry" })}</button></section>
      : search.emptyScenario ? <section><StateHeading>{t({ key: "resources.helpEmpty" })}</StateHeading></section>
      : home ? <><section className="help-popular"><h2>{t({ key: "resources.popular" })}</h2><div>{helpPopularIds.map(id => {
        const article = findHelpArticle(id);
        return article && <Link key={id} to={helpArticlePath(id)} state={articleState}>{helpArticleTitle(article, locale)}<ChevronRight aria-hidden="true" size={15}/></Link>;
      })}</div></section>
      <h2 className="help-topics-title">{t({ key: "resources.collections" })}</h2>
      <div className="help-collections">{helpCollections.map(item => {
        const topic = helpCollectionCopy(item, locale);
        return <Link key={item.id} className="help-collection" to={{ pathname: `/help/collections/${item.id}`, search: location.search, hash: location.hash }} state={location.state}>
          <span className="help-collection-icon"><img src={item.icon} alt=""/></span><h3>{topic.name}</h3><p>{topic.description}</p>
          <small>{t({ key: "resources.archiveCount", values: { count: item.articleCount } })}</small>
        </Link>;
      })}</div></>
      : <><nav aria-label={t({ key: "resources.breadcrumb" })}><Link to={{ pathname: "/help", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "resources.collections" })}</Link>{search.collectionId && <> › {collectionName}</>}</nav>
        <h1>{search.query ? t({ key: "resources.searchResults", values: { query: search.query } }) : collectionName}</h1>{copy && <p>{copy.description}</p>}
        <p className="help-reference-note">{t({ key: "resources.articleCount", values: { count: available.length } })}</p>
        {available.length ? <div className="help-result-list">{available.map(article => <Link key={article.id} to={helpArticlePath(article.id)} state={articleState}>{helpArticleTitle(article, locale)}<ChevronRight aria-hidden="true" size={16}/></Link>)}</div>
          : <p role="status">{t({ key: search.collectionId && !collection && search.collectionId !== "2521928" ? "resources.collectionMissing" : search.query ? "resources.helpNoMatch" : "resources.collectionEmpty" })}</p>}
      </>}
  </div>;
}
