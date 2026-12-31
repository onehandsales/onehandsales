import { Controller, Get, Req, Res, type CanActivate, type ExecutionContext } from "@nestjs/common";
import type { Request, Response } from "express";
import type { ApplicationLogger } from "@/shared/application/ports/application-logger.port";
import { httpInput, sendHttpReply } from "@/shared/presentation/http/http-boundary";
import { HttpFailure, type HttpInput, type HttpRoute } from "@/shared/presentation/http/http-contract";
import { AdminVerificationError, VerifyAdminUseCase, type AdminAttempt } from "../../application/use-cases/verify-admin.use-case";

const eventKey = "auth.admin.me.verify";
const status = { AUTH_REQUIRED: 401, SESSION_EXPIRED: 401, InactiveUser: 403, ADMIN_FORBIDDEN: 403, READ_FAILED: 503 };

// 기능 : 기존 제품 앱에 자동 등록하지 않는 격리 전용 한 경로의 외피와 오류를 정의합니다.
export function adminVerificationRoute(responseBytes: number): HttpRoute {
  return {
    path: "/admin/api/me", method: "GET", code: eventKey, audience: "admin",
    credentials: "omit", headers: [], bearer: "required", legacyAdminMedia: true, responseBytes, success: { 200: "json" },
    // 기능 : 중복·구문 검사를 마친 query의 의미상 금지는 인증 뒤에 판단한다.
    validate(input) {
      if (input.query.size) throw new HttpFailure();
      return "read";
    },
    errors: Object.entries(status).map(([error, statusCode]) => ({ error, statusCode })),
    // 기능 : 계정 존재나 내부 메시지를 외부에 추가로 전달하지 않는다.
    mapError(error) {
      if (error instanceof AdminVerificationError) return { statusCode: status[error.reason], error: error.reason };
    },
  };
}

// 역할 : 관리자 전용 Guard가 확인한 요청만 같은 앱의 최종 조회로 인계합니다.
export class AdminVerificationGuard implements CanActivate {
  private readonly attempts = new WeakMap<HttpInput, AdminAttempt>();

  // 기능 : 격리 조립에서 같은 조회와 진단 포트를 바인딩합니다.
  constructor(private readonly verify: VerifyAdminUseCase, private readonly logger: ApplicationLogger) {}

  // 기능 : 공통부가 검사한 단일 Bearer만 사용하고 현재 역할과 활성 세션을 함께 확인합니다.
  async canActivate(context: ExecutionContext) {
    // 1. 공통부의 자격 문법 검사를 통과한 요청만 받는다.
    const input = httpInput(context.switchToHttp().getRequest<Request>());
    try {
      const token = input.headers.get("authorization")?.slice(7);
      if (!token) throw new AdminVerificationError("AUTH_REQUIRED");
      // 2. 서명과 첫 권한 검사를 모두 통과하면 이 요청의 최종 조회에만 인계한다.
      this.attempts.set(input, await this.verify.authenticate(token, input.budget, input.signal));
      return true;
    } catch (error) {
      this.record(input, { error });
      throw error;
    }
  }

  // 기능 : 현재 요청의 검증 결과를 한 번만 넘기고 다른 요청의 재사용을 막습니다.
  take(input: HttpInput) {
    const attempt = this.attempts.get(input);
    this.attempts.delete(input);
    if (!attempt) throw new AdminVerificationError("AUTH_REQUIRED");
    return attempt;
  }

  // 기능 : 실제 전송 종료 로그와 구분해 검증 결과만 구조화합니다.
  record(input: HttpInput, result: "verified" | { error: unknown }) {
    // 원인값이 없는 예외도 실패다. 성공은 응답을 넘긴 호출자만 명시한다.
    const code = result === "verified" ? result :
      result.error instanceof AdminVerificationError ? result.error.reason :
      result.error instanceof HttpFailure ? result.error.code : "INTERNAL_ERROR";
    const level = code === "verified" ? "log" : code === "READ_FAILED" || code === "INTERNAL_ERROR" ? "error" : "warn";
    try {
      this.logger[level](JSON.stringify({ eventKey, requestId: input.requestId, code }));
    } catch {
      // 진단 실패로 조회나 응답을 다시 시도하지 않는다.
    }
  }
}

// 역할 : 기존 MeController와 함께 등록하지 않는 관리자 본인 확인 경계입니다.
@Controller("admin/api")
export class AdminVerificationController {
  // 기능 : Guard의 요청 인계와 Auth 조회를 동일 조립에서 받습니다.
  constructor(private readonly guard: AdminVerificationGuard, private readonly verify: VerifyAdminUseCase) {}

  // API : 직접 입력한 App 자격의 현재 관리자 본인만 9필드로 반환합니다.
  @Get("me")
  async me(@Req() request: Request, @Res() response: Response) {
    const input = httpInput(request);
    try {
      // 1. Guard 이후 변경된 기기·세대·권한을 독립 조회한다.
      const result = await this.verify.current(this.guard.take(input));
      // 2. 검증된 표시 필드만 직렬화하고 송신 기한을 마지막으로 검사한다.
      sendHttpReply(response, 200, result.identity, result.beforeSend);
      this.guard.record(input, "verified");
    } catch (error) {
      this.guard.record(input, { error });
      throw error;
    }
  }
}
