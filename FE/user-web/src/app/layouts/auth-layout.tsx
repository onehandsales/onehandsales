import { OneHandBrand } from "@/components/ui/onehand-brand";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/entry.css";
import { authReturnQuery } from "@/features/preview";
import { safeHelpOrigin } from "@/features/public-help";
import "@/styles/auth.css";
import "@/styles/auth-presentation.css";
import { Link,Outlet,useLocation } from "react-router-dom";

// 기능 : 로그인·가입은 공개 사이트와 같은 시각 기준을 적용하고 기존 인증 복귀 문맥을 유지한다.
export function AuthLayout() {
  const location = useLocation();
  const helpOrigin = safeHelpOrigin(location.state?.helpAuthOrigin);
  const helpReturn = helpOrigin && /^\/(?:help|support)(?:[/?#]|$)/i.test(helpOrigin) ? helpOrigin : null;
  const { pathname, state, search } = location; const query = authReturnQuery(search); const signup = /^\/signup\/*$/i.test(pathname);
  const publicEntry = signup || /^\/login\/*$/i.test(pathname);
  const { t } = useLocale();
  return <div className={`auth-layout onehand-entry${publicEntry ? " public-auth-entry" : ""}`}>
    <header className="auth-header entry-header"><Link to="/" aria-label={t({ key: "entry.home" })}><OneHandBrand /></Link>
      <nav aria-label={t({ key: "entry.authNav" })}><LanguageSelector variant={publicEntry ? "menu" : "native"} /><Link to={(signup ? "/login" : "/signup") + query} state={state}>{t({ key: signup ? "entry.login" : "entry.signup" })}</Link></nav></header>
    <main id="main-content" tabIndex={-1}><div className="entry-form-area"><Outlet /></div></main>
    {helpReturn && <div className="auth-return"><Link to={helpReturn} state={state?.helpAuthReturnState ?? null}>{t({ key: "entry.helpReturn" })}</Link></div>}
  </div>;
}
