import type { PublicCompanyProfile } from "@/features/company-setup/model/company-types";
import { useLocale } from "@/lib/i18n/use-locale";
import { useLogoUrl } from "../hooks/use-company-logo";
import { companyCountryCopy } from "../model/settings-copy";

// 기능 : 공개 페이지와 설정의 미리보기에서 같은 공개 필드와 상태만 표시한다.
export function PublicCompanySummary({ company, heading: Heading }: { company?: PublicCompanyProfile; heading: "h1" | "h3" }) {
  const { t } = useLocale();
  const url = useLogoUrl(company?.enabled ? company.logo : null);
  if (!company?.enabled) return <>
    <Heading>{t({ key: company ? "company.profileOff" : "company.profileMissing" })}</Heading>
    <p>{t({ key: company ? "company.profileOffHint" : "company.profileMissingHint" })}</p>
  </>;
  return <>
    {url && <img src={url} alt={t({ key: "company.companyLogo" })} />}
    <Heading>{company.name}</Heading>
    <p>{companyCountryCopy(company.country, t)}</p>
  </>;
}
