// 의미 : 원본의 과거 외부 주소는 안내용 문자열이며 앱에서 요청하지 않는다.
export const companyDestinations = {
  "affiliate-application": { title: "Affiliate application", source: "https://hellobonsai.firstpromoter.com/", origin: "/affiliates", description: "Affiliate applications are currently unavailable." },
  "affiliate-contact": { title: "Contact the affiliate team", source: "mailto:affiliates@hellobonsai.com", origin: "/affiliates", description: "Contact the affiliate team at the address below." },
  careers: { title: "Open positions", source: "https://bonsai.crew.work/jobs", origin: "/careers", description: "Current openings are unavailable. Please try again later." },
  "cookie-policy": { title: "Cookie Policy", source: "https://www.iubenda.com/privacy-policy/35324406/cookie-policy", origin: "/legal/privacy", description: "The cookie policy is currently unavailable." },
  "privacy-contact": { title: "Privacy contact", source: "mailto:team@hellobonsai.com", origin: "/legal/privacy", description: "Contact the privacy team at the address below." },
  linkedin: { title: "LinkedIn", source: "https://www.linkedin.com/company/bonsai/", origin: "/", description: "This LinkedIn page is currently unavailable." },
  twitter: { title: "Twitter", source: "https://twitter.com/bonsaiinc", origin: "/", description: "This social page is currently unavailable." },
} as const;
export type CompanyDestinationId = keyof typeof companyDestinations;
export const companyRoutes = [
  { path: "/affiliates", title: "Affiliate Program" }, { path: "/careers", title: "Careers" },
  { path: "/legal/privacy", title: "Privacy" }, { path: "/legal/terms", title: "Terms & Conditions" },
  ...Object.entries(companyDestinations).map(([id, item]) => ({ path: `/outbound/${id}`, title: item.title })),
];
// 기능 : 등록된 외부 인계 ID만 고정한 로컬 안내로 해석한다.
export function findCompanyDestination(id: string) { return Object.hasOwn(companyDestinations, id) ? companyDestinations[id as CompanyDestinationId] : undefined; }
