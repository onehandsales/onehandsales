import { Link, useLocation, useParams } from "react-router-dom";
import { useLogoUrl } from "@/features/company-settings/hooks/use-company-logo";
import { companyCountryCopy } from "@/features/company-settings/model/settings-copy";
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
  const url = useLogoUrl(company?.logo ?? null);
  const returnTo = state?.companySettingsReturn;
  const fromSettings = returnTo?.pathname === "/app/settings/company";

  return (
    <main id="main-content" tabIndex={-1} className="workspace-public-profile">
      <div className="workspace-public-profile-card">
        {company?.enabled ? <>
          {url && <img src={url} alt={t({ key: "company.companyLogo" })} />}
          <h1>{company.name}</h1>
          <p>{companyCountryCopy(company.country, t)}</p>
        </> : <>
          <h1>{t({ key: company ? "company.profileOff" : "company.profileMissing" })}</h1>
          <p>{t({ key: company ? "company.profileOffHint" : "company.profileMissingHint" })}</p>
        </>}
        <nav>
          {fromSettings ? <Link to={{ pathname: returnTo.pathname, search: returnTo.search, hash: returnTo.hash }} state={returnTo.state}>
            {t({ key: "company.companyHeading" })}
          </Link> : <Link to="/">{t({ key: "company.publicSite" })}</Link>}
        </nav>
      </div>
    </main>
  );
}
