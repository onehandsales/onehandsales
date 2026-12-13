import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import { useHelpSearchForm } from "../hooks/use-help-search-form";
import { useHelpNotice } from "../hooks/use-help-notice";
import { canonicalHelpPath } from "../data/help-navigation";
import { HelpAppLink } from "./help-app-link";
import { HelpBack } from "./help-back";
import { HelpOutbound } from "./help-outbound";

// 기능 : 도움말 검색과 공통 표시 언어, 기존 문의·작업공간 목적지를 연결한다.
export function HelpHeader() {
  const { t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const search = useHelpSearchForm();
  const notice = useHelpNotice();
  const sourceLanguage = params.get("lang") ?? "en";
  const home = canonicalHelpPath(location.pathname) === "/help" && !(params.get("q") ?? "").trim() && sourceLanguage === "en";
  // 기능 : 보관 주소의 언어 조건만 제거하며 현재 검색·앵커·출발 상태를 유지한다.
  function chooseEnglish() {
    const next = new URLSearchParams(params);
    next.delete("lang");
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, preventScrollReset: true });
  }
  return <header className={`help-header ${home ? "is-home" : ""}`}>
    <div className="help-container">
      <div className="help-topbar">
        <Link to="/help" aria-label={t({ key: "resources.helpHome" })}><OneHandBrand/></Link>
        <nav aria-label={t({ key: "resources.helpNav" })}>
          <Link to="/">{t({ key: "publicSite.home" })}</Link><HelpAppLink>{t({ key: "resources.app" })}</HelpAppLink>
          <button type="button" onClick={event => notice.openNotice("feature", event.currentTarget)}>{t({ key: "resources.requests" })}</button>
        </nav>
        <LanguageSelector/>
      </div>
      {!canonicalHelpPath(location.pathname).startsWith("/help/articles/") && <HelpBack supportOnly/>}
      {home && <h1>{t({ key: "resources.helpHero" })}</h1>}
      <form className="help-search" role="search" onSubmit={search.submit}>
        <input type="search" aria-label={t({ key: "resources.searchHelpInput" })} placeholder={t({ key: "resources.searchHelpInput" })} maxLength={256} value={search.draft}
          onChange={event => search.change(event.currentTarget.value)} onCompositionStart={() => { search.composing.current = true; }} onCompositionEnd={() => { search.composing.current = false; }}
          onKeyDown={event => { if (event.key === "Enter" && (search.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}/>
        <button type="submit" aria-label={t({ key: "resources.searchHelp" })}><Search aria-hidden="true" size={21}/></button>
      </form>
      {sourceLanguage !== "en" && <select aria-label={t({ key: "resources.legacyLang" })} value={sourceLanguage} onChange={chooseEnglish}>
        <option value={sourceLanguage} disabled>{t({ key: "resources.legacyLabel", values: { code: sourceLanguage } })}</option><option value="en">English</option>
      </select>}
    </div>
    {notice.notice && <HelpOutbound kind={notice.notice} onClose={notice.closeNotice}/>}
  </header>;
}
