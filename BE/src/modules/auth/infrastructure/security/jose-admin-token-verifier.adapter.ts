import { AdminVerificationError, type AdminTokenVerifier } from "../../application/use-cases/verify-admin.use-case";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
// 기존 CommonJS 서버와 동일하게 ESM 전용 라이브러리를 고정 경로로 불러온다.
const loadJose = new Function("return import('jose')") as () => Promise<typeof import("jose")>;

// 역할 : 별도 조립이 전달한 키와 발급 범위만 사용하며 로컬 목 경로를 제공하지 않습니다.
export class JoseAdminTokenVerifier implements AdminTokenVerifier {
  private readonly key: Uint8Array;

  // 기능 : 키·발급자·단일 대상이 준비되지 않은 조립을 거절합니다.
  constructor(key: Uint8Array, private readonly issuer: string, private readonly audience: string) {
    if (!(key instanceof Uint8Array) || key.byteLength < 32 || !issuer.trim() || !audience.trim()) {
      throw new Error("Missing Admin verification settings");
    }
    this.key = new Uint8Array(key);
  }

  // 기능 : 서명된 계정·세션·세대와 UTC 기한만 반환합니다.
  async verify(token: string) {
    const { jwtVerify } = await loadJose();
    try {
      // 1. 발급자나 알고리즘 선택을 요청에 맡기지 않는다.
      const { payload } = await jwtVerify(token, this.key, { algorithms: ["HS256"],
        issuer: this.issuer, audience: this.audience, requiredClaims: ["sub", "iat", "exp", "sessionId", "loginVersion"] });
      const { sub, sessionId, loginVersion, iat, exp } = payload;
      // 2. 초에서 밀리초로 바꾸어도 정확한 양수 세대의 자격만 채택한다.
      if (payload.aud !== this.audience || typeof sub !== "string" || !uuid.test(sub) ||
          typeof sessionId !== "string" || !uuid.test(sessionId) ||
          typeof loginVersion !== "number" || !Number.isInteger(loginVersion) || loginVersion < 1 || loginVersion > 2147483647 ||
          typeof iat !== "number" || typeof exp !== "number" || !Number.isSafeInteger(iat) || !Number.isSafeInteger(exp) ||
          !Number.isSafeInteger(exp * 1000) || iat < 0 || iat * 1000 > Date.now() || iat >= exp) throw new Error();
      return Object.freeze({ userId: sub.toLowerCase(), sessionId: sessionId.toLowerCase(),
        generation: loginVersion, issued: iat * 1000, expires: exp * 1000 });
    } catch {
      throw new AdminVerificationError("AUTH_REQUIRED");
    }
  }
}
