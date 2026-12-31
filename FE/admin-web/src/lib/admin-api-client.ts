import { env } from "@/lib/env";

// 역할 : 구 앱 호출에만 전달하는 요청 옵션입니다.
type AdminApiClientOptions = RequestInit & {
  accessToken?: string | null;
};

let adminAccessToken: string | null = null;

// 기능 : 기존 앱에만 모듈 자격을 저장합니다. 격리 요청은 이 값을 읽지 않습니다.
export function setAdminApiAccessToken(accessToken: string | null) {
  adminAccessToken = accessToken;
}

// 기능 : 기존 앱의 로그아웃에서 보관하던 자격을 제거합니다.
export function clearAdminApiAccessToken() {
  adminAccessToken = null;
}

// 기능 : 구 관리자 앱의 호출·오류 형식을 유지합니다.
export async function adminApiClient<TResponse>(
  path: string,
  options: AdminApiClientOptions = {}
): Promise<TResponse> {
  // 1. 구 앱의 매체와 모듈 자격 대체 동작을 유지한다.
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  const accessToken = options.accessToken ?? adminAccessToken;

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  // 2. 기존 환경의 관리자 경로와 기존 오류 표시를 그대로 사용한다.
  const response = await fetch(`${env.apiUrl}/admin/api${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`Admin API request failed: ${response.status}`);
  }

  // 3. 구 앱에서만 기존 응답 타입 단언을 유지한다.
  return response.json() as Promise<TResponse>;
}

// 기능 : 격리된 관리자 본인 조회만 고정 주소로 한 번 전송합니다.
export function requestAdminIdentity(origin: string, token: string, signal: AbortSignal) {
  signal.throwIfAborted();
  return fetch(origin + "/admin/api/me", {
    method: "GET", mode: "cors", credentials: "omit", redirect: "error",
    referrerPolicy: "no-referrer", cache: "no-store", signal,
    headers: { Authorization: "Bearer " + token },
  });
}
