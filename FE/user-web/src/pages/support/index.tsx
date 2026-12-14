import { BookOpen, ChevronRight, LayoutGrid, Mail } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { CommercialAudiences } from "@/features/public-commercial";
import { helpArticlePath, helpFaqLinks, HelpOutbound, useHelpNotice, useHelpOriginState } from "@/features/public-help";
import { publicLabel } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/public-help.css";

// 기능 : 문의 안내와 도움말을 원래 경로·출발 문맥으로 연결한다.
export function SupportPage() {
  const { locale, t } = useLocale();
  const notice = useHelpNotice();
  const location = useLocation();
  const helpOrigin = useHelpOriginState();
  if (location.pathname !== "/support") {
    return <Navigate to={{ pathname: "/support", search: location.search, hash: location.hash }} state={location.state} replace/>;
  }
  return <><CommercialAudiences/>
    <div className="support-page public-container">
      <section className="support-hero">
        <h1>{t({ key: "commercialSite.support" })}</h1>
        <p>{t({ key: "commercialSite.supportIntro" })}</p>
      </section>
      <section id="channels" className="support-channels" aria-label={t({ key: "commercialSite.channels" })}>
        <article>
          <Mail aria-hidden="true"/>
          <h2>{t({ key: "commercialSite.emailSupport" })}</h2>
          <p>{t({ key: "commercialSite.emailDescription" })}</p>
          <button type="button" className="public-feature-link" onClick={event => notice.openNotice("email", event.currentTarget)}>{t({ key: "commercialSite.emailCta" })}</button>
        </article>
        <article>
          <LayoutGrid aria-hidden="true"/>
          <h2>{t({ key: "commercialSite.appSupport" })}</h2>
          <p>{t({ key: "commercialSite.appDescription" })}</p>
          <button type="button" className="public-feature-link" onClick={event => notice.openNotice("app", event.currentTarget)}>{t({ key: "commercialSite.appCta" })}</button>
        </article>
        <article>
          <BookOpen aria-hidden="true"/>
          <h2>{publicLabel("Help Center", locale)}</h2>
          <p>{t({ key: "commercialSite.helpDescription" })}</p>
          <Link className="public-feature-link" to="/help" state={{ ...helpOrigin, supportOrigin: helpOrigin.helpOrigin }}>{t({ key: "commercialSite.helpCta" })}</Link>
        </article>
      </section>
      <section className="support-faq">
        <h2>{t({ key: "commercialSite.faq" })}</h2>
        <ul>{helpFaqLinks.map(item => <li key={item.id}>
          <Link to={helpArticlePath(item.id)} state={{ ...helpOrigin, supportOrigin: helpOrigin.helpOrigin }}>{publicLabel(item.label, locale)}<ChevronRight size={18} aria-hidden="true"/></Link>
        </li>)}</ul>
      </section>
    </div>
    {notice.notice && <HelpOutbound kind={notice.notice} onClose={notice.closeNotice}/>}
  </>;
}
