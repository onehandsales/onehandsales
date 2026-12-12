// 근거 : 기존 외부 주소는 읽기용 참고 자료로 표시한다.
const companyDocuments = {
  "/affiliates": "commercialSite.affiliate",
  "/careers": "commercialSite.careers",
  "/legal/privacy": "commercialSite.privacy",
  "/legal/terms": "commercialSite.terms",
} as const;

const companyDestinations = {
  "affiliate-application": { title: "commercialSite.affiliateApplicationTitle", source: "https://hellobonsai.firstpromoter.com/", origin: "/affiliates", description: "commercialSite.affiliateApplicationDescription" },
  "affiliate-contact": { title: "commercialSite.affiliateContactTitle", source: "mailto:affiliates@hellobonsai.com", origin: "/affiliates", description: "commercialSite.affiliateContactDescription" },
  careers: { title: "commercialSite.careersDestinationTitle", source: "https://bonsai.crew.work/jobs", origin: "/careers", description: "commercialSite.careersDestinationDescription" },
  "cookie-policy": { title: "commercialSite.cookieTitle", source: "https://www.iubenda.com/privacy-policy/35324406/cookie-policy", origin: "/legal/privacy", description: "commercialSite.cookieDescription" },
  "privacy-contact": { title: "commercialSite.privacyContactTitle", source: "mailto:team@hellobonsai.com", origin: "/legal/privacy", description: "commercialSite.privacyContactDescription" },
  linkedin: { title: "commercialSite.linkedinTitle", source: "https://www.linkedin.com/company/bonsai/", origin: "/", description: "commercialSite.linkedinDescription" },
  twitter: { title: "commercialSite.twitterTitle", source: "https://twitter.com/bonsaiinc", origin: "/", description: "commercialSite.twitterDescription" },
} as const;

export type CompanyDestinationId = keyof typeof companyDestinations;
export const companyRoutes = [
  ...Object.keys(companyDocuments).map(path => ({ path })),
  ...Object.keys(companyDestinations).map(id => ({ path: `/outbound/${id}` })),
];

// 기능 : 등록된 외부 인계 ID만 로컬 안내로 해석한다.
export function findCompanyDestination(id: string) {
  return Object.hasOwn(companyDestinations, id) ? companyDestinations[id as CompanyDestinationId] : undefined;
}

// 기능 : 정적 문서와 안내의 제목을 라우트와 화면에서 같은 현지어 키로 읽는다.
export function companyTitleKey(path: string) {
  if (Object.hasOwn(companyDocuments, path)) return companyDocuments[path as keyof typeof companyDocuments];
  return path.startsWith("/outbound/") ? findCompanyDestination(path.slice("/outbound/".length))?.title : undefined;
}
