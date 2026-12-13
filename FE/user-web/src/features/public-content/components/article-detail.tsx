import { Link, useLocation } from "react-router-dom";
import { SignupForm, SignupLink, PublicLink, publicLabel, readPublicOrigin, usePublicExperience } from "@/features/public-web";
import type { PublicIntentOptions } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";
import { intlLocales } from "@/lib/i18n/locale";
import { allArticles, recommendedArticles } from "../data/article-catalog";
import { articleCategory, articleCopy, readArticleBody } from "../data/article-copy";
import { articleSections } from "../data/article-sections";
import { useArticleReading } from "../hooks/use-article-reading";
import { ArticleCard } from "./blog-list";
import { ArticleBackLink, ArticleLink } from "./article-links";
import { ArticleParagraph } from "./article-paragraph";

// 기능 : 기사에서 기존 공개 가입 경로와 읽던 위치를 인계한다.
function ArticleBanner({ intentOptions }: { intentOptions: PublicIntentOptions }) {
  const { t } = useLocale();
  return <aside className="article-banner"><p>{t({ key: "resources.articleCta" })}</p><SignupLink source="blog-article-banner" intentOptions={intentOptions}>{t({ key: "publicSite.startFree" })}</SignupLink></aside>;
}

// 기능 : 원문에 있는 연결을 유지하며 소개 문단을 현재 읽기 언어로 표시한다.
function ArticleIntroduction() {
  const { locale, t } = useLocale();
  const body = readArticleBody(locale);
  const contracts = <PublicLink href="/templates/contracts">{t({ key: "resources.contractLink" })}</PublicLink>;
  const agreements = <PublicLink href="/templates/agreements">{t({ key: "resources.agreementLink" })}</PublicLink>;
  const creative = <ArticleLink to="/blog/what-is-a-creative-agency">{t({ key: "resources.creativeLink" })}</ArticleLink>;
  const agencies = <ArticleLink to="/blog/top-digital-agencies">{t({ key: "resources.agencyLink" })}</ArticleLink>;
  return <div className="article-intro">{body
    ? <><p>{body.intro[0]} {contracts} · {agreements}</p><p>{body.intro[1]} {creative}</p><p>{body.intro[2]} {agencies}</p></>
    : <><p>Digital marketing is an ever-evolving industry, forcing businesses to stay agile in order to survive and constantly get new clients to sign {contracts} or {agreements}.</p><p>When you’re trying to figure out how to start a digital marketing agency, or {creative}, there are many pitfalls awaiting you. It’s easy to get lost in the storm, and many new ventures crash before they ever really get going.</p><p>You need a solid strategy for success from the very outset. Here are seven essential steps that you should take to get your agency off the ground and maybe be one day among the {agencies}.</p></>}</div>;
}

// 기능 : 출처의 일부만 수록된 글에서 문단·목차·관련 읽기·가입 인계를 연결한다.
export function ArticleDetail({ slug }: { slug: string }) {
  const { locale, t } = useLocale();
  const location = useLocation();
  const { scope } = usePublicExperience();
  const intentOptions = { returnTo: location.pathname + location.search + location.hash, returnOrigin: readPublicOrigin(location.state?.articleOrigin, scope) };
  const source = allArticles.find(item => item.id === slug);
  const article = source && articleCopy(source, locale);
  const { active, showSignup, headingRef, signupRef, visitSection } = useArticleReading();
  const body = readArticleBody(locale);
  const date = new Intl.DateTimeFormat(intlLocales[locale], { dateStyle: "long", timeZone: "UTC" }).format(new Date("2022-12-11"));
  const sections = articleSections.map((section, index) => ({
    ...section,
    title: body?.titles[index] ?? section.title,
    paragraphs: !body ? section.paragraphs : index === 0 ? [body.basics] : index === 1 ? body.niche : index === 7 ? [body.ending] : [],
    list: body && index === 0 ? [body.landing] : section.list,
  }));
  if (!article) return <section className="article-unavailable public-container"><ArticleBackLink/><h1>{t({ key: "resources.articleMissing" })}</h1><p>{t({ key: "resources.articleUnavailable" })}</p></section>;
  if (!article.hasObservedDetail) return <section className="article-unavailable public-container"><ArticleBackLink/><p>{article.category}</p><h1>{article.title}</h1><p>{article.author}</p><img src={article.image} alt=""/><p>{article.summary}</p><p className="article-evidence-note">{t({ key: "resources.articleUnavailable" })}</p></section>;
  return <article className="article-page public-container">
    <header className="article-heading">
      <ArticleBackLink/><p className="article-tags"><Link to="/blog?category=Start+a+business">{articleCategory("Start a business", locale)}</Link><PublicLink href="/software/agencies">{publicLabel("Agencies", locale)}</PublicLink></p>
      <h1 ref={headingRef} tabIndex={-1}>{article.title}</h1>
      <div className="article-byline"><p><img src={article.portrait} alt=""/>{article.author}</p><p>{t({ key: "resources.updated", values: { date } })} · {t({ key: "resources.readTime" })}</p></div>
      <ArticleBanner intentOptions={intentOptions}/>
    </header>
    <div className="article-columns">
      <nav className="article-toc" aria-label={t({ key: "resources.contents" })}><h2>{t({ key: "resources.contents" })}</h2>
        {sections.map(section => <Link key={section.id} to={{ pathname: location.pathname, search: location.search, hash: `#${section.id}` }} state={location.state} replace
          aria-current={active === section.id ? "location" : undefined} onClick={event => visitSection(event, section.id)}>{section.title}</Link>)}
      </nav>
      <div id="article-body" className="article-body">
        <p className="article-evidence-note">{t({ key: "resources.excerpt" })}</p><ArticleIntroduction/>
        {sections.map(section => <section key={section.id} aria-labelledby={section.id}><h2 id={section.id} tabIndex={-1}>{section.title}</h2>
          {section.paragraphs.map(paragraph => <ArticleParagraph key={paragraph} text={paragraph}/>)}
          {section.list && <ul>{section.list.map(item => <li key={item}>{item}</li>)}</ul>}
          {section.image && <img className="article-inline-image" src={section.image} alt={t({ key: "resources.teamImage" })} width="424" height="282"/>}
          {section.partial && <p className="article-evidence-note">{t({ key: "resources.sectionMissing" })}</p>}
        </section>)}
        <p><SignupLink source="blog-article-ending" className="article-inline-signup" intentOptions={intentOptions}>{t({ key: "publicSite.startFree" })}</SignupLink></p>
        <figure className="article-award"><img src="/bonsai-blog/softwareworld.png" alt="" width="180" height="180"/><figcaption>{t({ key: "resources.award" })}</figcaption></figure>
        <ArticleBanner intentOptions={intentOptions}/>
      </div>
    </div>
    <aside className={`article-recommended ${active && active !== "personal-foundation" && active !== "next-level" ? "is-visible" : ""}`} aria-label={t({ key: "resources.recommended" })}>
      <h2>{t({ key: "resources.related" })}</h2><div className="blog-grid">{recommendedArticles.map(item => <ArticleCard key={item.id} article={item}/>)}</div>
    </aside>
    {showSignup && <aside ref={signupRef} className="article-signup"><p>{t({ key: "resources.articleCta" })}</p><SignupForm source="blog-sticky-email" intentOptions={intentOptions}/></aside>}
  </article>;
}
