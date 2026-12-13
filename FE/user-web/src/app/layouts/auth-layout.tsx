import { OneHandBrand } from "@/components/ui/onehand-brand";
import { LanguageSelector } from "@/components/ui/language-selector";
import { EntryIntro } from "@/features/mock-auth";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/entry.css";
import { authReturnQuery } from "@/features/preview";
import { safeHelpOrigin } from "@/features/public-help";
import "@/styles/auth.css";
import { Link,Outlet,useLocation } from "react-router-dom";

// 기능 : 공개 탐색·내부 앱과 분리한 인증 전용 헤더·배경·안내를 제공한다.
export function AuthLayout() {
  const location = useLocation();
  const helpOrigin = safeHelpOrigin(location.state?.helpAuthOrigin);
  const helpReturn = helpOrigin && /^\/(?:help|support)(?:[/?#]|$)/i.test(helpOrigin) ? helpOrigin : null;
  const { pathname, state, search } = location; const query = authReturnQuery(search); const signup = /^\/signup\/*$/i.test(pathname); const login = /^\/login\/*$/i.test(pathname);
  const { t } = useLocale();
  return <div className={"auth-layout onehand-entry" + (signup ? " onehand-entry--signup" : login ? " onehand-entry--split" : "")}>
    <header className="auth-header entry-header"><Link to="/" aria-label={t({ key: "entry.home" })}><OneHandBrand /></Link>
      <nav aria-label={t({ key: "entry.authNav" })}><LanguageSelector /><Link to={(signup ? "/login" : "/signup") + query} state={state}>{t({ key: signup ? "entry.login" : "entry.signup" })}</Link></nav></header>
    <main id="main-content" tabIndex={-1}>{login && <EntryIntro />}<div className="entry-form-area"><Outlet /></div></main>
    {helpReturn && <div className="auth-return"><Link to={helpReturn} state={state?.helpAuthReturnState ?? null}>{t({ key: "entry.helpReturn" })}</Link></div>}
  </div>;
}
