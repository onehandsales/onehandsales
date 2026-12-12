import { ReferralAffiliateReturn } from "@/features/referral";
import { useLocation } from "react-router-dom";
import { CommercialAudiences } from "@/features/public-commercial";
import { AffiliateContent, CareersContent, LegalContent, CompanyOutbound, companyPath } from "@/features/public-company";
import "@/styles/public-company.css";
// 기능 : 회사 문서별 화면을 조립하고 같은 문서의 새 이력에서는 제어와 초점을 보존한다.
export function CompanyPage() {
  const { pathname } = useLocation();
  const path = companyPath(pathname);
  if (path?.startsWith("/outbound/")) return <CompanyOutbound key={path} id={path.slice("/outbound/".length)} />;
  return <>{path === "/affiliates" && <div className="affiliate-return-area public-container"><ReferralAffiliateReturn /></div>}<CommercialAudiences />{path === "/affiliates" ? <AffiliateContent /> : path === "/careers" ? <CareersContent /> : <LegalContent key={path} kind={path === "/legal/privacy" ? "privacy" : "terms"} />}</>;
}
