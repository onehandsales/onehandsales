import { useLocale } from "@/lib/i18n/use-locale";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PublicLink, SignupLink, publicLabel, usePublicOrigin } from "@/features/public-web";
import { introductionContent } from "../data/introduction-data";

// 기능 : 원본의 열두 양식을 같은 slug의 G06 목 목적지와 최초 CRM 복귀 이력으로 연결한다.
export function CrmTemplates() {
  const { locale, t } = useLocale();
  const origin = usePublicOrigin();
  return <section className="intro-templates public-container"><h2>{t({ key: "publicSite.browseForms" })}</h2>
    <div className="intro-template-grid">{introductionContent.crm.templates.map(template => <Link className="intro-template-card" key={template.id} to={template.path} state={{ templateOrigin: origin }}>
      <span><img src={template.icon} alt="" />{publicLabel(template.type, locale)}</span><h3>{publicLabel(template.title, locale)}</h3><span className="intro-card-arrow" aria-hidden="true">➜</span>
    </Link>)}</div>
    <PublicLink className="public-button" href="/templates/forms">{t({ key: "publicSite.formsLink" })}</PublicLink>
    <div className="intro-resource-cta"><span aria-hidden="true">➜</span><h3>{t({ key: "publicSite.templateSignup" })}</h3><p>{t({ key: "publicSite.templateSignupDetail" })}</p><SignupLink source="crm-templates">{t({ key: "publicSite.startFree" })}</SignupLink></div>
  </section>;
}

// 기능 : 실제 CRM 처리 없이 원본 질문과 보관본 답변을 키보드로 펼치고 닫는다.
export function CrmFaq() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const { locale, t } = useLocale();
  const content = [
    ["faqLead", "faqLeadAnswer"],
    ["faqQualify", "faqQualifyAnswer"],
    ["faqWho", "faqWhoAnswer"],
  ] as const;
  return <section className="intro-faq public-container"><h2>{t({ key: "publicSite.faq" })}</h2>
    <div className="intro-faq-list">{introductionContent.crm.faq.map((item, index) => <div className="intro-faq-item" key={item.id}>
      <h3><button type="button" aria-expanded={expanded === item.id} aria-controls={`${item.id}-answer`} id={`${item.id}-question`}
        onClick={() => setExpanded(current => current === item.id ? null : item.id)}>{t({ key: `publicSite.${content[index]![0]}` })}<span className="intro-faq-chevron" aria-hidden="true" /></button></h3>
      <div id={`${item.id}-answer`} role="region" aria-labelledby={`${item.id}-question`} hidden={expanded !== item.id}>
        <p>{t({ key: `publicSite.${content[index]![1]}` })}</p>
        {item.paragraphs.flatMap(chunks => chunks.filter(chunk => chunk.href)).map(chunk =>
          <PublicLink href={chunk.href} className="public-feature-link" key={chunk.href}>{publicLabel(chunk.text, locale)}</PublicLink>
        )}
      </div>
    </div>)}</div>
  </section>;
}
