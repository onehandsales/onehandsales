// 기능 : 허용된 앱 별칭과 객체 ID를 보존하고 외부·탈출·잘못된 인코딩의 복귀 주소를 거부한다.
export function previewReturnPath(value: string | null) {
  if (!value || !/^\/app(?:[/?#]|$)/i.test(value) || value.includes("\\")) return "/app";
  try {
    const parsed = new URL(value, "https://preview.invalid");
    if (parsed.origin !== "https://preview.invalid" || !/^\/app(?:\/|$)/i.test(parsed.pathname)) return "/app";
    // 이유 : 디코딩은 형식 검사에만 사용하며 ID의 대소문자나 이스케이프 표기를 덮어쓰지 않는다.
    decodeURIComponent(parsed.pathname);
    return parsed.pathname + parsed.search + parsed.hash;
  } catch { return "/app"; }
}

// 기능 : 인증·온보딩 단계 사이에서 검증된 내부 복귀 경로만 query로 전달한다.
export function authReturnQuery(search: string) {
  const returnTo = previewReturnPath(new URLSearchParams(search).get("returnTo"));
  return returnTo === "/app" ? "" : "?returnTo=" + encodeURIComponent(returnTo);
}
