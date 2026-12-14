import { useLocale } from "@/lib/i18n/use-locale";
import { Link, Navigate, useLocation } from "react-router-dom";
import { TemplateCatalog, TemplateDetail, InvoiceTemplate, templates, templateTypes, templateRoutes, quotePath } from "@/features/public-template";
import { CommercialAudiences } from "@/features/public-commercial";
import { publicDestinations } from "@/features/public-web";
import "@/styles/public-template.css";

// 의미 : 이미 등록된 공개 경로만 정규화하며 공개 ID나 계정 문서 경로는 만들지 않는다.
const registeredPaths = [...templateRoutes.map(route => route.path), ...templateTypes.map(type => `/templates/${type.toLowerCase()}`), ...publicDestinations.filter(item => item.goal === "G06").map(item => item.path.split(/[?#]/)[0] ?? "/templates")];

// 기능 : 등록된 공개 경로의 별칭을 교체하고 카탈로그·청구서 안내·상세의 경계를 조립한다.
export function TemplatesPage() {
  const { t } = useLocale();
  const location = useLocation();
  const { pathname } = location;
  const comparablePath = pathname.replace(/\/+$/, "").toLowerCase();
  const categoryPath = /^\/templates\/([^/]+)\/*$/i.exec(pathname);
  // 이유 : 미등록 분류도 카탈로그의 부재 안내로 보내며 임의 템플릿 선택으로 바꾸지 않는다.
  const canonicalPath = registeredPaths.find(path => path.toLowerCase() === comparablePath) ?? (categoryPath ? `/templates/${categoryPath[1]}` : undefined);
  if (canonicalPath && canonicalPath !== pathname) return <Navigate replace to={{ pathname: canonicalPath, search: location.search, hash: location.hash }} state={location.state} />;
  const item = templates.find(item => item.path === pathname);
  const destination = publicDestinations.find(item => item.path === pathname);
  const category = pathname.split("/")[2];
  const missingCategory = pathname.startsWith("/templates/") && Boolean(category) && !templateTypes.some(type => type.toLowerCase() === category);
  const missingDetail = !item && !pathname.startsWith("/templates") && pathname !== "/invoice-template";
  const fallback = { id: pathname.slice(1).replaceAll("/", "--"), title: destination?.label ?? t({ key: "publicTemplates.template" }), path: pathname, type: "Unconfirmed", industry: "", image: "", sourceImage: "", observedLabel: "" };
  return <>{pathname !== quotePath && <CommercialAudiences />}{pathname === "/invoice-template" ? <InvoiceTemplate /> : item || missingDetail ? <TemplateDetail key={pathname} item={item ?? fallback} /> : missingCategory ? <section className="public-container template-unavailable"><h1>{t({ key: pathname === "/templates/scopes-of-work" ? "publicTemplates.scopeOfWork" : "publicTemplates.categoryMissing" })}</h1><p>{t({ key: "publicTemplates.categoryMissingNote" })}</p><Link className="public-text-link" to="/templates">{t({ key: "publicTemplates.allTemplates" })}</Link></section> : <TemplateCatalog />}</>;
}
