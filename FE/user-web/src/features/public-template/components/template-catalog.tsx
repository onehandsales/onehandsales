import { useLocale } from "@/lib/i18n/use-locale";
import { templateLabel } from "../data/template-copy";
import { useLocation } from "react-router-dom";
import { SignupLink } from "@/features/public-web";
import { templateIndustries, templateTypes } from "../data/template-catalog";
import { useTemplateSearch } from "../hooks/use-template-search";
import { TemplateCard } from "./template-card";

// 기능 : 유형·업종·검색·페이지 결과와 로컬 조회의 빈 상태·실패·재시도를 표시한다.
export function TemplateCatalog() {
  const { locale, t } = useLocale();
  const search = useTemplateSearch();
  const location = useLocation();
  const intentOptions = { returnTo: location.pathname + location.search + location.hash };
  const { result } = search;
  return <div className="template-catalog public-container" id="catalog">
    <section className="template-catalog-hero"><h1>{t({ key: "publicTemplates.heading" })}</h1><p>{t({ key: "publicTemplates.intro" })}</p>
      <SignupLink source="template-catalog" intentOptions={intentOptions}>{t({ key: "publicSite.startFree" })}</SignupLink>
    </section>
    <label className="template-search">{t({ key: "publicTemplates.search" })}<input type="search" maxLength={256} value={search.draft}
      onChange={event => search.setDraft(event.currentTarget.value)} onCompositionStart={() => search.setComposing(true)} onCompositionEnd={() => search.setComposing(false)} /></label>
    <div className="template-type-filters" aria-label={t({ key: "publicTemplates.types" })}>{templateTypes.map(type => <button key={type} type="button" aria-pressed={search.type === type} onClick={() => search.select("type", type)}>{templateLabel(type, locale)}</button>)}</div>
    <div className="template-catalog-layout"><aside className="template-industries" aria-label={t({ key: "publicTemplates.industries" })}><h2 className="sr-only">{t({ key: "publicTemplates.industry" })}</h2><button type="button" aria-label={t({ key: "publicTemplates.allIndustries" })} aria-pressed={!search.industry} onClick={() => search.select("industry", "")}>{templateLabel("All", locale)}</button>{templateIndustries.map(industry => <button type="button" key={industry} aria-pressed={search.industry === industry} onClick={() => search.select("industry", industry)}>{templateLabel(industry, locale)}</button>)}</aside>
      <section className="template-results" aria-label={t({ key: "publicTemplates.results" })} aria-busy={result.isFetching}>
        {result.isPending ? <p role="status">{t({ key: "publicTemplates.loading" })}</p> : result.isError ? <div role="alert"><p>{t({ key: "publicTemplates.loadError" })}</p><button type="button" className="public-button" onClick={() => void result.refetch()}>{t({ key: "common.retry" })}</button></div> : result.data.items.length ? <><div className="template-grid">{result.data.items.map(item => <TemplateCard key={item.id} item={item} />)}</div><nav className="template-pagination" aria-label={t({ key: "publicTemplates.pages" })}><button type="button" disabled={result.data.page === 1} onClick={() => search.select("page", String(result.data.page - 1))}>{t({ key: "resources.previous" })}</button><span>{result.data.page} / {result.data.pages}</span><button type="button" disabled={result.data.page === result.data.pages} onClick={() => search.select("page", String(result.data.page + 1))}>{t({ key: "resources.next" })}</button></nav></> : <div className="template-empty"><h2>{t({ key: result.data.empty ? "publicTemplates.empty" : "publicTemplates.noMatch" })}</h2><p>{t({ key: result.data.empty ? "publicTemplates.emptyNote" : "publicTemplates.changeFilters" })}</p><button type="button" onClick={search.clearSearch}>{t({ key: "resources.clear" })}</button></div>}
      </section></div>
  </div>;
}
