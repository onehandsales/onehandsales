import type { RequestTimeBudget } from "@/shared/application/ports/transaction-manager.port";

// 역할 : 소유 모듈이 노출을 허용한 오류만 HTTP 경계로 전달합니다.
export type HttpErrorResponse = {
  statusCode: number;
  error: string;
  field?: string;
  retryable?: boolean;
};

// 역할 : 실제 자격·인가 전 판별하는 전송 외피입니다. 헤더 이름은 소문자입니다.
export type HttpInput = {
  readonly requestId: string;
  readonly budget: RequestTimeBudget;
  readonly signal: AbortSignal;
  readonly headers: ReadonlyMap<string, string>;
  readonly cookies: ReadonlyMap<string, string>;
  readonly path: readonly string[];
  readonly query: ReadonlyMap<string, string>;
  readonly body: unknown;
};

// 역할 : 업무가 명시한 단일 경로의 분기 합집합과 판별 후의 책임을 구분합니다.
export type HttpRoute = {
  readonly code: string;
  readonly path: string;
  readonly method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  readonly audience: "user" | "admin";
  readonly credentials: "omit" | "include";
  readonly headers: readonly string[];
  readonly cookies?: readonly string[];
  readonly bearer?: "required" | "optional";
  // 구 Admin client가 빈 GET에 붙이는 JSON 매체 표기만 수용한다.
  readonly legacyAdminMedia?: true;
  readonly expose?: readonly ("content-disposition" | "retry-after" | "x-submission-write" | "x-submission-read")[];
  readonly jsonBytes?: number;
  readonly responseBytes: number;
  readonly success: Partial<Record<200 | 201 | 202 | 204, "json" | "empty" | "binary">>;
  readonly originError?: "AUTH_ORIGIN_DENIED" | "InvalidRefreshOrigin";
  readonly sizeError?: "REQUEST_TOO_LARGE";
  readonly beforeOrigin?: (headers: ReadonlyMap<string, string>, cookies: ReadonlyMap<string, string>) => boolean;
  // Guard 뒤 소유자가 분기별 필수·금지 조합을 검사하고 실행 가능성을 결정합니다.
  readonly validate: (input: HttpInput) => "read" | "change";
  // 의미 : 소유자가 공개를 승인한 고정 조합이다. 실제 예외의 임의 문자열은 그대로 사용하지 않는다.
  readonly errors?: readonly HttpErrorResponse[];
  readonly mapError?: (error: unknown) => HttpErrorResponse | undefined;
};

const failures = {
  VALIDATION_FAILED: 400, InvalidRefreshOrigin: 400, AUTH_REQUIRED: 401, SESSION_EXPIRED: 401,
  FORBIDDEN: 403, AUTH_ORIGIN_DENIED: 403, NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413, REQUEST_TOO_LARGE: 413, UNSUPPORTED_MEDIA_TYPE: 415,
  INTERNAL_ERROR: 500, READ_FAILED: 503, RESULT_UNKNOWN: 503,
};

// 역할 : 원문 예외나 사용자 입력 없이 고정 오류만 전달합니다.
export class HttpFailure extends Error {
  // 기능 : 코드와 status가 독립적으로 바뀌지 않게 합니다.
  constructor(readonly code: keyof typeof failures = "VALIDATION_FAILED") {
    super(code);
  }

  // 기능 : 허용된 응답 필드만 생성합니다.
  response(): HttpErrorResponse {
    return { statusCode: failures[this.code], error: this.code };
  }
}

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

// 기능 : 경로에서 허용한 소속 헤더 쌍과 명령 키를 목적별로 확인합니다.
export function validatePurpose(headers: ReadonlyMap<string, string>, workspace: boolean, command: boolean): void {
  const membership = headers.get("x-workspace-membership");
  const revision = headers.get("x-membership-revision");
  const key = headers.get("idempotency-key");
  if (workspace ? !uuid.test(membership ?? "") || !/^(0|[1-9]\d{0,9})$/.test(revision ?? "") ||
      Number(revision) > 2147483647 : membership !== undefined || revision !== undefined) throw new HttpFailure();
  if (command ? !key || !uuid.test(key) || key[14] !== "4" || !/[89ab]/i.test(key.charAt(19)) :
    key !== undefined) throw new HttpFailure();
}

// 기능 : 신뢰 경계가 주입한 단일 추적값만 사용하며 목적 헤더와 충돌하면 폐기합니다.
export function trustedId(fields: ReadonlyMap<string, string[]>, trusted: boolean): string | undefined {
  const values = fields.get("x-request-id");
  const id = values?.[0];
  if (!trusted || values?.length !== 1 || !id || !uuid.test(id)) return;
  for (const [name, entries] of fields) {
    if (name !== "x-request-id" && entries.some(value => value.toLowerCase().includes(id.toLowerCase()))) return;
  }
  return id;
}
