import type { FormTemplate } from "./form-types";
export const formTypes = ["Client Intake", "Client Request", "Client Onboarding", "Registration", "Contact forms", "Research", "Feedback", "Other"];
export const formIndustries = ["Beauty & Self-Care", "Health", "Design", "Marketing", "Coaching", "Accounting & Finance", "Photography", "Legal", "Consulting", "Architecture", "Real Estate", "Development", "Event Planning", "Other"];
// 기능 : 검색은 표본 제목에 적용하고 탭 표시와 실제 선택 분류를 독립 관리한다.
export function formCatalog(templates: FormTemplate[], search: string, type: string, industry: string, page: number) {
  const searched = templates.filter(row => row.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const filtered = searched.filter(row => (!type || row.types.includes(type)) && (!industry || row.industries.includes(industry)));
  const pages = Math.max(1, Math.ceil(filtered.length / 11)); const validPage = Math.min(pages, Math.max(1, page));
  return { searched, filtered, pages, page: validPage, visible: filtered.slice((validPage - 1) * 11, validPage * 11) };
}
