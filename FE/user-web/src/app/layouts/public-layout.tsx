import { matchPath, Outlet, useLocation } from "react-router-dom";
import { PublicFooter, PublicHeader, usePublicExperience } from "@/features/public-web";
import type { PublicIntentOptions } from "@/features/public-web";
import { usePreviewEnvironment } from "@/features/preview";
import { templateRoutes, TemplateDetailHeader, quotePath } from "@/features/public-template";
import { companyPath, readCompanyOrigin } from "@/features/public-company";
import "@/styles/public-web.css";
import "@/styles/public-presentation.css";

// 기능 : 공개 레이아웃과 공통 탐색를 조립하고 회사 화면의 전체 URL과 외부 안내 복귀를 가입에 인계한다.
export function PublicLayout() {
  const location = useLocation(); const { pathname } = location;
  const { scope } = usePublicExperience();
  const { state } = usePreviewEnvironment();
  const introduction = ["/crm", "/software/consulting", "/software/small-businesses"].some(path => matchPath(path, pathname));
  const company = companyPath(pathname);
  const signupIntentOptions: PublicIntentOptions | undefined = company ? { returnTo: pathname + location.search + location.hash, returnOrigin: readCompanyOrigin(location.state?.companyOriginEntry, scope), returnOriginKind: "company" } : undefined;
  const commercial = ["/pricing", "/reviews"].some(path => matchPath(path, pathname));
  const content = pathname === "/blog" || pathname.startsWith("/blog/") || pathname === "/invoice-generator";
  const template = pathname.startsWith("/templates") || templateRoutes.some(route => route.path === pathname) || pathname.includes("-template");
  return <div className={`public-web onehand-public ${introduction ? "public-introduction" : ""} ${commercial ? "public-commercial" : ""} ${company ? "public-company" : ""} ${company === "/careers" ? "is-careers" : ""} ${company === "/affiliates" ? "is-affiliate" : ""} ${content ? "public-content" : ""} ${template ? "public-template" : ""} ${matchPath("/pricing", pathname) ? "is-pricing" : ""} ${matchPath("/software/small-businesses", pathname) ? "is-small-business" : ""}`}>{pathname === quotePath ? <TemplateDetailHeader /> : <PublicHeader key={pathname} signedIn={Boolean(state.session)} signupIntentOptions={signupIntentOptions} />}<main id="main-content" tabIndex={-1}><Outlet /></main><PublicFooter/></div>;
}
