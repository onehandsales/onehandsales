import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import { findHelpArticle, helpArticlePath, helpCollections, helpRelatedIds } from "../data/help-catalog";
import { helpArticleTitle, helpCollectionCopy, helpSectionTitle } from "../data/help-copy";
import { portalSections } from "../data/portal-sections";
import { useHelpNotice } from "../hooks/use-help-notice";
import { useHelpReading } from "../hooks/use-help-reading";
import { HelpBack } from "./help-back";
import { useHelpOriginState } from "../hooks/use-help-origin-state";
import { HelpFeedback } from "./help-feedback";
import { HelpOutbound } from "./help-outbound";
import { PortalArticleBody } from "./portal-article-body";

// 기능 : 확인된 도움말과 미수록 글을 표시하고 목차·관련 글·피드백·읽기 복귀를 연결한다.
export function HelpArticle({ id }: { id: string }) {
  const { locale, t } = useLocale();
  const article = findHelpArticle(id);
  const location = useLocation();
  const reading = useHelpReading(id);
  const notice = useHelpNotice();
  const articleState = useHelpOriginState();
  if (!article) return <section className="help-container help-index"><h1>{t({ key: "resources.helpNotFound" })}</h1><p>{t({ key: "resources.articleUnavailable" })}</p><HelpBack/></section>;
  const collection = helpCollections.find(item => item.id === article.collectionId);
  const title = helpArticleTitle(article, locale);
  return <div className="help-container help-detail">
    <nav className="help-breadcrumb" aria-label={t({ key: "resources.breadcrumb" })}>
      <Link to={{ pathname: "/help", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "resources.collections" })}</Link>
      {collection && <> › <Link to={{ pathname: `/help/collections/${collection.id}`, search: location.search, hash: location.hash }} state={location.state}>{helpCollectionCopy(collection, locale).name}</Link></>}
      {article.bodyAvailable && <> › <Link to={{ pathname: "/help/collections/2521928", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "resources.businessPlan" })}</Link></>}
    </nav>
    <header className="help-reading-heading"><h1>{title}</h1>{article.bodyAvailable && <p className="help-subtitle">{t({ key: "resources.portalSubtitle" })}</p>}</header>
    <div className="help-article-grid">
      {article.bodyAvailable && <aside className="help-toc" aria-label={t({ key: "resources.contents" })}><h2>{t({ key: "resources.contents" })}</h2>
        {portalSections.map(section => <Link key={section.id} to={{ pathname: location.pathname, search: location.search, hash: `#${section.id}` }} state={location.state} replace preventScrollReset
          aria-current={reading.active === section.id ? "location" : undefined} onClick={event => reading.visitSection(event, section.id)}>{helpSectionTitle(section, locale)}</Link>)}
      </aside>}
      <article>{article.bodyAvailable ? <>
        <p className="help-reference-note">{t({ key: "resources.portalArchive" })}</p><PortalArticleBody open={notice.openNotice}/>
        <section className="help-related"><h2>{t({ key: "resources.related" })}</h2><div>{helpRelatedIds.map(relatedId => {
          const related = findHelpArticle(relatedId);
          return related && <Link key={relatedId} to={helpArticlePath(relatedId)} state={articleState}>{helpArticleTitle(related, locale)}<ChevronRight aria-hidden="true" size={15}/></Link>;
        })}</div></section><HelpFeedback key={article.id} articleId={article.id}/>
      </> : <section className="help-missing"><h2>{t({ key: "resources.helpMissing" })}</h2><p>{t({ key: "resources.helpMissingNote" })}</p></section>}
        <HelpBack/>
      </article>
    </div>
    {notice.notice && <HelpOutbound kind={notice.notice} onClose={notice.closeNotice}/>}
  </div>;
}
