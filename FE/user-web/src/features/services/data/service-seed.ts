import type { ServiceCategory, ServiceLibrary, ServiceTemplate, ServiceUnit } from "../model/service-types";

const categories = [
  { sourceCategoryId: "branding", name: "Branding", color: "#779385" },
  { sourceCategoryId: "design", name: "Design", color: "#f26b59" },
  { sourceCategoryId: "graphic-design", name: "Graphic Design", color: "#636b68" },
  { sourceCategoryId: "marketing", name: "Marketing", color: "#eb8b32" },
];
// 기능 : 원본에 보인 서비스 표본만 독립 workspace ID로 초기화한다.
export function serviceSeed(workspaceId: string): ServiceLibrary {
  const local: ServiceCategory[] = categories.map(row => ({ ...row, id: `${workspaceId}:service-category-${row.sourceCategoryId}` }));
  const rows: [string, number, ServiceUnit, string][] = [["Brand Design",250000,"fixed","branding"],["Business Card Design",10000,"fixed","graphic-design"],["Deck Design",20000,"fixed","design"],["Flyer Design",5000,"item","design"],["Icon Design",100000,"fixed","design"],["Logo Design",80000,"fixed","design"],["Poster Design",25000,"item","graphic-design"],["UX Design",500000,"fixed","design"],["Website Design",15000,"hour","marketing"],["Website Redesign",80000,"day","design"]];
  return { categories: local, services: rows.map(([name, priceMinor, unit, category], index) => ({ id: `${workspaceId}:service-seed-${index + 1}`, workspaceId, revision: 0, name, priceMinor, unit, currency: "USD", description: name === "Flyer Design" ? "Design, layout and copy of a flyer based on the brand style guide. A reusable flyer template shall be provided in its raw file." : "", categoryId: local.find(row => row.sourceCategoryId === category)!.id, templateId: null })) };
}
// 기능 : 화면에서 직접 읽은 카탈로그 항목만 템플릿 원본으로 구성한다.
function template(id: string, name: string, description: string, priceMinor: number, unit: ServiceUnit, industry: string, categoryName: string, sourceCategoryId: string, color: string): ServiceTemplate {
  return { id: `service-template:${id}`, name, description, priceMinor, unit, currency: "USD", industry, category: { name: categoryName, sourceCategoryId, color } };
}
const catalog = [
  template("coaching", "1:1 Coaching Session", "Determination of coaching outcomes for the client. Weekly sessions of 60 to 90 minutes. Weekly feedback regarding performance and achievement of key milestones.", 10000,"hour","Coaching","Coaching","coaching","#68b7b2"),
  template("3d-design", "3D Design", "Create 3D designs for product visualization, concept prototyping, and virtual experiences. This is done based on client objectives and budget.",10000,"hour","Design","Design","design","#f26b59"),
  template("3d-modeling", "3D Modeling Architecture", "Create 3D models of architectural projects and buildings, including the use of various software tools.",15000,"hour","Architecture","Architectural Design","architectural-design","#7dcfe5"),
  template("3d-visualization", "3D Visualization", "Create 3D models and renderings of a project to help visualize the design and layout. This includes creating realistic visuals and animations.",25000,"hour","Architecture","Architecture","architecture","#7dcfe5"),
  template("api", "API integration and development", "Creation and integration of custom APIs for systems to connect with third-party services. This includes API design, development, testing, and documentation to ensure secure and reliable data exchange and integration with other platforms.",8000,"hour","Development","Software Development","software-development","#f26b59"),
  template("team", "Cross-functional team management and collaboration", "Manage cross-functional teams involved in product development. Ensure effective communication and collaboration between teams to ensure timely and efficient product development.",12000,"hour","Product","Product Management","product-management","#eb8b32"),
  template("persona", "Persona development", "Conduct user research and analysis to gain insights into user behaviors, needs, and preferences. Develop user personas that represent target user groups and their characteristics.",100000,"item","Product","Product Management","product-management","#eb8b32"),
  template("backlog", "Product feature prioritization and backlog management", "Prioritize features and tasks based on user needs and business goals. Manage product backlog and ensure that product development stays on track.",10000,"hour","Product","Product Management","product-management","#eb8b32"),
  template("launch", "Product launch planning and execution", "Develop and execute a comprehensive product launch plan that includes marketing, PR, and sales activities. Includes coordination with cross-functional teams and alignment with business goals.",1000000,"fixed","Product","Product Management","product-management","#eb8b32"),
  template("roadmap", "Product roadmap creation", "Creation of a detailed product roadmap that outlines the timeline and milestones for a product's development and release. Includes prioritization of features and tasks, estimation of resources and costs, and alignment with business goals.",500000,"fixed","Product","Product Management","product-management","#eb8b32"),
];
// 기능 : 카탈로그 원본이 소비자의 변경에 노출되지 않게 독립된 값으로 반환한다.
export function serviceTemplates(): ServiceTemplate[] { return catalog.map(row => ({ ...row, category: { ...row.category } })); }
