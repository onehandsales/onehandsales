// 기능 : 회사 화면의 정적 경로만 해석하고 외부 목적지 식별자의 대소문자는 원문대로 보존한다.
export function companyPath(pathname: string): string | undefined {
  const path = pathname.replace(/\/+$/, "");
  if (/^\/outbound\//i.test(path)) return "/outbound/" + path.slice("/outbound/".length);
  const lower = path.toLowerCase();
  return ["/affiliates", "/careers", "/legal/privacy", "/legal/terms"].includes(lower) ? lower : undefined;
}
