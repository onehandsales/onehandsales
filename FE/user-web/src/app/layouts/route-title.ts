import { matchPath } from "react-router-dom";
import { companyPath, companyTitleKey } from "@/features/public-company";
import type { MessageKey } from "@/lib/i18n/messages";
type PageKey = Extract<MessageKey, `page.${string}`>;
const sections: Record<string, PageKey> = {
  clients: "page.clients", projects: "page.projects", tasks: "page.tasks", invoices: "page.invoices",
  proposals: "page.proposals", contracts: "page.contracts", "time-tracking": "page.time",
  services: "page.services", forms: "page.forms", scheduling: "page.scheduling", booking: "page.scheduling",
  bookkeeping: "page.bookkeeping", expenses: "page.bookkeeping", profile: "page.profile",
  notifications: "page.notifications", company: "page.company", branding: "page.branding", team: "page.team",
  integrations: "page.integrations", subscription: "page.subscription", "client-mode": "page.clientMode",
  referral: "page.referral", perks: "page.perks",
};
const publicPages: Record<string, PageKey> = {
  signup: "page.signup", login: "page.login", password: "page.password", "two-factor": "page.verification",
  "verify-email": "page.verification", auth: "page.verification", onboarding: "page.setup",
  help: "page.help", support: "page.support", pricing: "page.pricing", reviews: "page.reviews",
  blog: "page.blog", templates: "page.templates", book: "page.scheduling", f: "page.forms",
  invite: "page.invitation", referral: "page.referral", "invoice-generator": "page.invoices",
  about: "page.companyInfo", careers: "page.companyInfo", affiliates: "page.referral", u: "page.profile",
};
// 기능 : 경로의 업무 식별자/검색값을 바꾸지 않고 문서 제목의 공통 의미만 선택한다.
export function routeTitleKey(pathname: string, notFound = false) {
  if (notFound) return "page.notFound";
  const company = companyPath(pathname);
  const companyTitle = company && companyTitleKey(company);
  if (companyTitle) return companyTitle;
  if (matchPath("/outbound/reviews/:id", pathname)) return "commercialSite.reviewsList";
  if (matchPath("/preview/subscription", pathname)) return "commercialSite.selectionTitle";
  const parts = pathname.toLowerCase().split("/").filter(Boolean);
  if (parts[0] === "app") {
    const section = parts[1] === "settings" || parts[1] === "pending" ? parts[2] : parts[1];
    return section && Object.hasOwn(sections, section) ? sections[section]! : "page.workspace";
  }
  if (parts[0] === "crm") return "page.publicCrm";
  if (parts[0] === "software" && parts[1] === "consulting") return "page.publicConsulting";
  if (parts[0] === "software" && parts[1] === "small-businesses") return "page.publicBusiness";
  const first = parts[0];
  if (first?.includes("-template")) return "page.templates";
  return first && Object.hasOwn(publicPages, first) ? publicPages[first]! : "page.home";
}
