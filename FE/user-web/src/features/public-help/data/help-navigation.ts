// 기능 : 도움말의 고정 경로만 정규화하고 실제 기사·분류 ID의 대소문자는 보존한다.
export function canonicalHelpPath(pathname: string) {
  return pathname.replace(/\/+$/, "").replace(/^\/help(?=\/|$)/i, "/help").replace(/^\/help\/(articles|collections)(?=\/|$)/i, match => match.toLowerCase());
}

// 기능 : 도움말·문의·기존 포털의 검증된 내부 복귀만 허용하고 경로 우회·외부 주소는 거부한다.
export function safeHelpOrigin(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || hasUnsafeCharacters(value)) return null;
  try {
    const url = new URL(value, "https://preview.invalid");
    const rawPath = value.split(/[?#]/)[0] ?? "";
    const decoded = decodeURIComponent(rawPath);
    if (hasUnsafeCharacters(decoded) || decoded.split("/").some(part => part === "." || part === "..") || url.pathname !== rawPath) return null;
    if (/^\/help(?:\/(?:articles|collections)\/[^/]+)?\/?$/i.test(url.pathname) || /^\/support\/?$/i.test(url.pathname)) return value;
    return url.pathname === "/app/clients" && url.searchParams.get("tab") === "portal" ? value : null;
  } catch { return null; }
}

// 기능 : 브라우저 URL 해석에서 다른 경로가 되는 역슬래시·공백·제어 문자를 거부한다.
function hasUnsafeCharacters(value: string) { return Array.from(value).some(char => char === "\\" || char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127); }
