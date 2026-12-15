import { ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { LanguageSelector } from "@/components/ui/language-selector";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import navigation from "../data/navigation-content.json";
import { publicLabel } from "../model/public-label";
import { PublicLink } from "./public-link";

// 기능 : 공개 자료와 정책 링크를 분류해 표시하고 기록된 외부 채널은 기존 안내로 연결한다.
export function PublicFooter({ showLanguage = false }: { showLanguage?: boolean }) {
  const { locale, t } = useLocale();
  return <footer className="public-footer">
    <div className="public-wide">
      <div className="public-footer-brand">
        <Link className="public-footer-logo" to="/" aria-label={t({ key: "publicSite.home" })}><OneHandBrand/></Link>
        {showLanguage && <LanguageSelector/>}
      </div>
      <div className="public-footer-grid">{navigation.footerGroups.map(group => <div key={group.title}>
        <h2>{publicLabel(group.title, locale)}</h2>
        {group.links.map(link => <PublicLink key={link.label} href={link.sourceHref}>{publicLabel(link.label, locale)}</PublicLink>)}
        {group.disclosures.map(item => <details key={item.label}><summary>{publicLabel(item.label, locale)}<ChevronDown size={15} aria-hidden="true"/></summary>
          <div>{item.links.map(link => <PublicLink key={`${link.label}:${link.sourceHref}`} href={link.sourceHref}>{publicLabel(link.label, locale)}</PublicLink>)}</div>
        </details>)}
      </div>)}</div>
      <div className="public-footer-social" aria-label={t({ key: "publicSite.sourceSocial" })}>
        <span>OneHand CRM</span>
        <div><PublicLink href="https://www.linkedin.com/company/bonsai/">Bonsai LinkedIn</PublicLink>
          <PublicLink href="https://twitter.com/bonsaiinc">Bonsai X</PublicLink></div>
      </div>
    </div>
    <div className="public-footer-wordmark" aria-hidden="true">OneHand CRM</div>
  </footer>;
}
