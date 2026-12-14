import { Link, useLocation, useNavigate } from "react-router-dom";
import type { MouseEvent } from "react";
import { SignupForm, SignupLink } from "@/features/public-web";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import { quotePath, templates, readTemplateType } from "../data/template-catalog";
import type { PublicTemplate } from "../data/template-catalog";
import { quoteCopy } from "../data/quote-copy";
import { templateLabel } from "../data/template-copy";
import { useTemplateCustomize } from "../hooks/use-template-customize";
import { useTemplateIntent, useTemplateOrigin } from "../hooks/use-template-origin";

// 기능 : 견적 상세의 간결한 헤더에서 표시 언어와 동일 템플릿 가입 진입을 제공한다.
export function TemplateDetailHeader() {
  const { t } = useLocale();
  const item = templates.find(item => item.path === quotePath)!;
  const options = useTemplateIntent(item);
  return <header className="template-detail-header"><div className="public-wide">
    <Link to="/" className="public-logo" aria-label={t({ key: "publicSite.home" })}><OneHandBrand/></Link>
    <div className="template-header-actions"><LanguageSelector/><SignupLink source="template-header" intentOptions={options}>{t({ key: "publicTemplates.get" })}</SignupLink></div>
  </div></header>;
}

// 기능 : 출발 목록·CRM 이력과 템플릿 미리보기·목차·가입 인계를 조립한다.
export function TemplateDetail({ item }: { item: PublicTemplate }) {
  const { locale, t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const known = item.path === quotePath;
  const { visible: customizeVisible, headingRef, customizeRef } = useTemplateCustomize(known);
  const { path: origin, fromCrm, goBack } = useTemplateOrigin();
  const options = useTemplateIntent(item);
  const title = templateLabel(item.title, locale);
  const titleLanguage = title === item.title && locale !== "en" ? "en" : undefined;
  const type = templateLabel(item.type, locale);
  const copy = quoteCopy(locale);
  const backLabel = t({ key: fromCrm ? "publicTemplates.backCrm" : "publicTemplates.back" });
  // 기능 : 키보드나 포인터로 목차를 선택하면 원래 앵커와 제목 초점을 함께 유지한다.
  function visitSection(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = `quote-section-${index}`;
    event.preventDefault();
    if (location.hash !== "#" + id) void navigate({ pathname: location.pathname, search: location.search, hash: "#" + id }, {
      replace: true, state: location.state, preventScrollReset: true, flushSync: true,
    });
    const section = document.getElementById(id);
    section?.scrollIntoView();
    section?.querySelector("h2")?.focus({ preventScroll: true });
  }

  return <div className={`template-detail ${known ? "is-observed-quote" : "is-metadata-detail"}`}>
    <nav className="template-breadcrumb public-container" aria-label={t({ key: "publicTemplates.breadcrumb" })}>
      <Link to="/">{t({ key: "publicSite.home" })}</Link><span>›</span><Link to={origin} onClick={goBack}>{fromCrm ? "CRM" : t({ key: "publicTemplates.heading" })}</Link><span>›</span>
      <Link to={`/templates?type=${readTemplateType(item.type)}`}>{type}</Link><span>›</span><span lang={titleLanguage}>{title}</span>
    </nav>
    <section className="template-detail-hero public-container">
      <h1 ref={headingRef} tabIndex={-1} lang={titleLanguage}>{title}</h1>
      {known && <p>{t({ key: "publicTemplates.quoteIntro" })}</p>}
      <SignupLink source="template-hero" intentOptions={options}>{t({ key: "publicTemplates.get" })}</SignupLink>
    </section>
    {known ? <>
      <div className="quote-reading public-container">
        <aside><h2>{t({ key: "resources.contents" })}</h2>
          {copy.headings.map((heading, index) => <Link key={index} replace state={location.state}
            to={{ pathname: location.pathname, search: location.search, hash: `#quote-section-${index}` }}
            onClick={event => visitSection(event, index)}>{heading}</Link>)}
        </aside>
        <article>{copy.intro.map(text => <p key={text}>{text}</p>)}
          {copy.headings.map((heading, index) => <section key={index} id={`quote-section-${index}`}><h2 tabIndex={-1}>{heading}</h2>
            {index === 2 ? <>{copy.pricing.map(text => <p key={text}>{text}</p>)}
              <figure><img src={item.image} alt={t({ key: "publicTemplates.quoteExample" })}/><figcaption>{t({ key: "publicTemplates.quoteExample" })}</figcaption></figure>
            </> : <p className="template-source-gap">{t({ key: "resources.sectionMissing" })}</p>}
          </section>)}
        </article>
      </div>
      <section className="quote-faq public-container"><h2>{t({ key: "publicTemplates.faq" })}</h2>
        {copy.faq.map(({ question, answer }) => <section key={question}><h3>{question}</h3><p>{answer}</p></section>)}
      </section>
      <section className="quote-more public-container"><details className="template-trust">
        <summary>{t({ key: "publicTemplates.archive" })}</summary>
        <div lang="en"><p>Bonsai archive · 1,023,928 documents · 500,000+ business owners</p>
          <img src="/bonsai-template/64ad4736c8a40abcb7cf43cd.svg" alt="G2 Top software"/>
          <img src="/bonsai-template/64ad47362f435960a742f956.svg" alt="Capterra Best app for businesses 4.7"/>
          <p>Quotation preview rating: 4.9</p>
        </div></details>
        <Link className="public-text-link" to={origin} onClick={goBack}>{backLabel}</Link>
      </section>
      {customizeVisible && <div ref={customizeRef} className="template-customize"><div className="public-container">
        <h2>{t({ key: "publicTemplates.customizeTitle" })}</h2><SignupForm source="template-customize" buttonLabel={t({ key: "publicTemplates.customize" })} intentOptions={options}/>
      </div></div>}
    </> : <section className="template-metadata public-container">
      {item.image && <img src={item.image} alt={t({ key: "publicTemplates.preview" })}/>}
      <h2>{t({ key: "publicTemplates.preview" })}</h2><p>{t({ key: "publicTemplates.detailsMissing" })}</p>
      <dl><dt>{t({ key: "publicTemplates.template" })}</dt><dd lang={titleLanguage}>{title}</dd><dt>{t({ key: "publicTemplates.type" })}</dt><dd>{type}</dd></dl>
      <Link to={origin} onClick={goBack} className="public-text-link">{backLabel}</Link>
    </section>}
  </div>;
}
