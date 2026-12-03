import { ReferralAffiliateReturn } from "@/features/referral";
import { useLocation } from "react-router-dom";
import { CommercialAudiences } from "@/features/public-commercial";
import { AffiliateContent, CareersContent, LegalContent, CompanyOutbound, companyPath } from "@/features/public-company";
import "@/styles/public-company.css";
// 기능 : 제휴·채용·정책의 공개 화면과 같은 사용자 추천 진입의 복귀 링크를 조립한다.
export function CompanyPage() {
  const { pathname, key } = useLocation();
  const path = companyPath(pathname);
  if (path?.startsWith("/outbound/")) return <CompanyOutbound key={key} id={path.slice("/outbound/".length)} />;
  return <><ReferralAffiliateReturn /><CommercialAudiences />{path === "/affiliates" ? <AffiliateContent /> : path === "/careers" ? <CareersContent /> : <LegalContent key={key} kind={path === "/legal/privacy" ? "privacy" : "terms"} />}</>;
}
