import { Link } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import content from "../data/company-content.json";
import { CompanyOutboundLink } from "./company-outbound";

const topHeadings = new Set(["Data Collected", "Bonsai’s Services", "General Rules About Creating Accounts"]);
const bottomHeadings = new Set(["Cookie Policy", "User Access Request", "Changes to the Privacy Policy"]);
const cookieAddress = "https://www.iubenda.com/privacy-policy/35324406/cookie-policy";

// 기능 : 정책 발췌의 문단·리스트와 외부 쿠키 안내를 보존한다.
function PrivacyBottom() {
  const paragraphs = content.legal.privacy.bottom.filter(text => text !== "\u200d");
  return <section className="privacy-bottom" aria-label="Privacy policy">{paragraphs.map((text, index) => {
    if (text.startsWith(cookieAddress)) return null;
    if (text.startsWith("You can find our complete")) {
      return <p key={index}>{text} <CompanyOutboundLink id="cookie-policy">{cookieAddress}</CompanyOutboundLink></p>;
    }
    if (text.startsWith("- ")) {
      if (paragraphs[index - 1]?.startsWith("- ")) return null;
      const end = paragraphs.findIndex((item, offset) => offset > index && !item.startsWith("- "));
      return <ul className="policy-request-items" key={index}>{paragraphs.slice(index, end === -1 ? undefined : end).map(item => <li key={item}>{item}</li>)}</ul>;
    }
    return bottomHeadings.has(text) ? <h2 key={index} className="policy-subtitle">{text}</h2> : <p key={index}>{text}</p>;
  })}</section>;
}

// 기능 : 원문·누락 구간과 관련 경로를 현재 언어의 소개 아래에 제공한다.
export function LegalContent({ kind }: { kind: "privacy" | "terms" }) {
  const { t } = useLocale();
  const privacy = kind === "privacy";
  const title = t({ key: privacy ? "commercialSite.privacy" : "commercialSite.terms" });
  return <div className={`legal-content is-${kind} public-container`}>
    <header className="company-heading"><h1>{title}</h1><p>{t({ key: "commercialSite.policyIntro" })}</p></header>
    <article className="policy-copy" aria-label={title}>
      <p>{t({ key: privacy ? "commercialSite.policyPrivacyTopics" : "commercialSite.policyTermsTopics" })}</p>
      <aside className="policy-omission"><p>{t({ key: "commercialSite.policyOmission" })}</p></aside>
      <details id="source" open>
        <summary id="reading">{t({ key: "commercialSite.policySource" })}</summary>
        <div className="policy-source" lang="en">
          {content.legal[kind].top.map((text, index) => topHeadings.has(text)
            ? <h2 key={index} className="policy-subtitle">{text}</h2> : <p key={index}>{text}</p>)}
          {privacy && <PrivacyBottom/>}
        </div>
      </details>
      <nav className="policy-links" aria-label={t({ key: "commercialSite.relatedPolicies" })}>
        <Link className="public-feature-link" to={privacy ? "/legal/terms" : "/legal/privacy"}>{t({ key: privacy ? "commercialSite.terms" : "commercialSite.privacy" })}</Link>
        {privacy && <CompanyOutboundLink className="public-feature-link" id="privacy-contact">{t({ key: "commercialSite.privacyContactTitle" })}</CompanyOutboundLink>}
      </nav>
    </article>
  </div>;
}
