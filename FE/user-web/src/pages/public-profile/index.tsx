import { Link, useLocation, useParams } from "react-router-dom";
import { PublicCompanySummary } from "@/features/company-settings/components/public-company-summary";
import { useCompanySetup } from "@/features/company-setup/data/company-context";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/workspace-settings.css";

// 기능 : 저장된 공개 필드만 표시하고 설정에서 온 경우 같은 회사 설정으로 복귀한다.
export function PublicProfilePage() {
  const { t } = useLocale();
  const { slug = "" } = useParams();
  const { state } = useLocation();
  const { store } = useCompanySetup();
  const company = store.publicCompany(slug);
  const returnTo = state?.companySettingsReturn;
  const fromSettings = returnTo?.pathname === "/app/settings/company";

  return (
    <main id="main-content" tabIndex={-1} className="workspace-public-profile">
      <div className="workspace-public-profile-card">
        <PublicCompanySummary company={company} heading="h1" />
        <nav>
          {fromSettings ? <Link to={{ pathname: returnTo.pathname, search: returnTo.search, hash: returnTo.hash }} state={returnTo.state}>
            {t({ key: "company.companyHeading" })}
          </Link> : <Link to="/">{t({ key: "company.publicSite" })}</Link>}
        </nav>
      </div>
    </main>
  );
}
