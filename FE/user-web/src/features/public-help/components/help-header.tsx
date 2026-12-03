import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useHelpSearchForm } from "../hooks/use-help-search-form";
import { useHelpNotice } from "../hooks/use-help-notice";
import { canonicalHelpPath } from "../data/help-navigation";
import { Search, Globe } from "lucide-react";
import { HelpAppLink } from "./help-app-link";
import { HelpOutbound } from "./help-outbound";
// 기능 : 도움말 전용 검색·English 선택·확인된 상단 목적지를 로컬 경로로 연결한다.
export function HelpHeader() {
  const location = useLocation(); const navigate = useNavigate(); const [params] = useSearchParams();
  const search = useHelpSearchForm(); const notice = useHelpNotice();
  const query = (params.get("q") ?? "").slice(0, 256).trim();
  const home = canonicalHelpPath(location.pathname) === "/help" && !query && (!params.has("lang") || params.get("lang") === "en"); const locale = params.get("lang") ?? "en";
  // 기능 : 확인된 English 자료로 돌아가며 검색 조건과 문서 위치를 보존한다.
  function chooseEnglish() { const next = new URLSearchParams(params); next.delete("lang"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, preventScrollReset: true }); }
  return <header className={`help-header ${home ? "is-home" : ""}`}><div className="help-container"><div className="help-topbar"><Link to="/help" aria-label="Bonsai Help Center"><img src="/bonsai-help/asset-00.png" alt="" /></Link><nav aria-label="Help navigation"><Link to="/">Go to Bonsai</Link><HelpAppLink>My Account</HelpAppLink><button type="button" onClick={event => notice.openNotice("feature", event.currentTarget)}>Feature Requests</button><label><Globe size={16} aria-hidden="true" /><span className="sr-only">Help language</span><select aria-label="Help language" value={locale} onChange={chooseEnglish}>{locale !== "en" && <option value={locale} disabled>Unavailable: {locale}</option>}<option value="en">English</option></select></label></nav></div>
    {home && <h1>FAQ: Answers and insights from the Bonsai Team</h1>}<form className="help-search" role="search" onSubmit={search.submit}><button type="submit" aria-label="Search help"><Search aria-hidden="true" size={24} /></button><input type="search" aria-label="Search for articles" placeholder="Search for articles..." maxLength={256} value={search.draft} onChange={event => search.change(event.currentTarget.value)} onCompositionStart={() => { search.composing.current = true; }} onCompositionEnd={() => { search.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (search.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }} /></form>
  </div>{notice.notice && <HelpOutbound kind={notice.notice} onClose={notice.closeNotice} />}</header>;
}
