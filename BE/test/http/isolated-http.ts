import { Controller, Delete, Get, Post, Query, Req, Res, type ExecutionContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Request, Response } from "express";
import { setTimeout as delay } from "node:timers/promises";
import { ChangeCommitUnknown } from "@/shared/application/ports/transaction-manager.port";
import { startRequestBudget } from "@/shared/infrastructure/prisma/prisma-transaction-scope";
import { RequestIdMiddleware } from "@/shared/presentation/middleware/request-id.middleware";
import { httpInput, installHttpBoundary, sendHttpReply } from "@/shared/presentation/http/http-boundary";
import { HttpFailure, validatePurpose, type HttpRoute } from "@/shared/presentation/http/http-contract";

export const userOrigin = "https://app.example.test";
export const adminOrigin = "https://admin.example.test";

// 기능 : 외부 연결·실제 업무 모듈 없이 로컬 임시 포트에 공통 전송 시험 대역을 엽니다.
export async function createIsolatedHttp(origin = userOrigin, timeoutMs = 1000, failLog = false) {
  const events: string[] = [];
  const order: string[] = [];
  const budgets = new Set<object>();
  const logs = { log: record, warn: record, error: record };
  // 기능 : 종료 기록의 개수와 안전 필드를 관찰합니다.
  function record(message: string) {
    events.push(message);
    if (failLog) throw new Error("PRIVATE-LOG");
  }

  // 기능 : 원시 입력은 공통부에서 검증하고 Nest pipe의 실제 순서만 관찰한다.
  const tracePipe = {
    // 기능 : 시험용 인자의 전달 차례를 기록합니다.
    transform(value: unknown) {
      order.push("pipe");
      return value;
    },
  };

  // 역할 : Guard 다음 pipe와 handler의 도달 여부를 기록합니다.
  @Controller("api/probe")
  class ProbeController {
    // API : 파일 전송의 노출 헤더와 실제 길이를 재현합니다.
    @Get("asset/file")
    file(@Res() res: Response) {
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Content-Disposition", "attachment");
      sendHttpReply(res, 200, Buffer.from([1, 2, 3]));
    }

    // API : 별도 출처가 적용되는 합성 경로의 응답을 반환합니다.
    @Get("admin/read")
    admin(@Res() res: Response) {
      sendHttpReply(res, 200, { ok: true });
    }

    // API : 조회 성공과 중단을 구분합니다.
    @Get(":id")
    async read(@Req() req: Request, @Res() res: Response) {
      const { path, budget, requestId } = httpInput(req);
      if (requestId !== Reflect.get(req, "requestId") || requestId !== res.getHeader("x-request-id") || !budgets.has(budget)) throw new Error();
      order.push("read");
      switch (path.at(-1)) {
        case "denied": throw new HttpFailure("SESSION_EXPIRED");
        case "missing": throw new HttpFailure("NOT_FOUND");
        case "error": throw new Error("PRIVATE-SQL");
        case "unmapped": throw new UnsafeMapping();
        case "incomplete": return;
        case "nested": return sendHttpReply(res, 200, { value: new Map() });
        case "number": return sendHttpReply(res, 200, { value: Number.NaN });
        case "root": return sendHttpReply(res, 200, { toJSON: () => null });
        case "failed": throw new HttpFailure("READ_FAILED");
        case "busy": return sendHttpReply(res, 200, new Proxy({ ok: true }, {
          // 기능 : 정상 DTO의 속성을 조회하는 동안 시한이 지나도록 한다.
          ownKeys(target) {
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, timeoutMs + 5);
            return Reflect.ownKeys(target);
          },
        }));
        case "slow": await delay(timeoutMs + 30); break;
        case "partial":
          res.write("first");
          await delay(15);
          throw new Error("PRIVATE-ERROR");
        case "sending":
          res.write("first");
          await delay(timeoutMs + 30);
          break;
        case "lost": res.destroy(); return;
      }
      sendHttpReply(res, 200, { ok: true });
    }

    // API : 합성 명령의 수신과 확정 응답을 구분합니다.
    @Post()
    async write(@Req() req: Request, @Res() res: Response, @Query(tracePipe) query: unknown) {
      void query;
      const input = httpInput(req);
      order.push("write");
      switch (input.query.get("mode")) {
        case "reset": res.destroy(); return;
        case "lost":
          // 첫 바이트를 보낸 뒤 끊긴 경우와 헤더 전 단절을 구별한다.
          res.status(201).setHeader("Content-Type", "application/json");
          res.write("{");
          await delay(30);
          res.destroy();
          return;
        case "unknown": throw new ChangeCommitUnknown();
        case "slow": await delay(timeoutMs + 30); break;
        case "accepted": return sendHttpReply(res, 202, { status: "pending" });
        case "start":
          res.setHeader("X-Submission-Read", "read");
          res.setHeader("X-Submission-Write", "write");
          break;
        case "advance": res.setHeader("X-Submission-Write", "next"); break;
      }
      sendHttpReply(res, 201, { ok: true });
    }

    // API : 결과 확인은 업무 실행 없이 같은 경로에서 판별합니다.
    @Delete()
    remove(@Req() req: Request, @Res() res: Response) {
      const result = httpInput(req).headers.get("x-team-mode") === "result";
      order.push(result ? "result" : "remove");
      if (result && httpInput(req).query.has("pending")) throw new Pending();
      sendHttpReply(res, 204);
    }

    // API : 쿠키 형식과 출처가 확인된 뒤의 자격 거절을 합성합니다.
    @Post("session")
    session(@Res() res: Response) {
      sendHttpReply(res, 201, { ok: true });
    }
  }

  // 1. 소유자가 허용한 분기와 오류만 선언한다.
  const read: HttpRoute = {
    code: "probe.read", path: "/api/probe/:id", method: "GET", credentials: "omit", audience: "user",
    headers: [], expose: ["content-disposition"], success: { 200: "json" }, responseBytes: 256,
    // 기능 : 매핑 실수로 내부 값이 반환되어도 공통부가 거절하는지 확인합니다.
    mapError(error) {
      if (error instanceof UnsafeMapping) return { statusCode: 409, error: "PRIVATE-SQL", field: "PRIVATE" };
    },
    // 기능 : 합성 조회의 미등록 query를 거절합니다.
    validate(input) {
      order.push("dto");
      if (input.path.at(-1) === "unclassified") return JSON.parse("null");
      if (input.query.size) throw new HttpFailure();
      return "read";
    },
  };
  const routes: HttpRoute[] = [
    read,
    { ...read, code: "probe.admin", path: "/api/probe/admin/read", audience: "admin" },
    { ...read, code: "probe.binary", path: "/api/probe/asset/file", success: { 200: "binary" } },
    {
      code: "probe.input", path: "/api/probe", method: "POST", credentials: "omit", audience: "user",
      headers: ["x-submission-init", "x-submission-proof"], jsonBytes: 64, responseBytes: 256,
      expose: ["x-submission-write", "x-submission-read"], success: { 201: "json", 202: "json" },
      // 기능 : 수신한 분기별로 하나의 제한 자격만 허용합니다.
      validate({ query, headers, body }) {
        order.push("dto");
        const mode = query.get("mode");
        if (headers.has("x-submission-init") !== (mode === "start") ||
            headers.has("x-submission-proof") !== (mode === "advance") ||
            !body || typeof body !== "object" || !("v" in body) || Object.keys(body).length !== 1 ||
            (body.v !== false && body.v !== 0)) throw new HttpFailure();
        return "change";
      },
    },
    {
      code: "probe.delete", path: "/api/probe", method: "DELETE", audience: "user", bearer: "required",
      credentials: "omit", headers: ["x-team-mode", "idempotency-key"], responseBytes: 256, success: { 204: "empty" },
      // 기능 : 명령과 결과 확인이 동일한 형식의 키를 요구하도록 합니다.
      validate({ headers }) {
        validatePurpose(headers, false, true);
        const mode = headers.get("x-team-mode");
        if (mode !== "result" && mode !== "apply") throw new HttpFailure();
        return mode === "result" ? "read" : "change";
      },
      errors: [{ statusCode: 409, error: "OPERATION_PENDING" }],
      // 기능 : 시험에서 지정한 미관찰 오류만 매핑합니다.
      mapError(error) {
        if (error instanceof Pending) return { statusCode: 409, error: "OPERATION_PENDING" };
      },
    },
    {
      code: "probe.session", path: "/api/probe/session", method: "POST", audience: "user",
      credentials: "include", headers: ["x-auth-context"], cookies: ["session"],
      beforeOrigin: (headers, cookies) => headers.get("x-auth-context") === "a".repeat(43) && cookies.get("session") === "valid",
      originError: "InvalidRefreshOrigin", success: { 201: "json" }, responseBytes: 256, validate: () => "change",
    },
  ];

  // 2. 기본 파서와 구형 전역 CORS를 등록하지 않고 가장 먼저 공통 수신기를 붙인다.
  const module = await Test.createTestingModule({ controllers: [ProbeController] }).compile();
  const app = module.createNestApplication({ bodyParser: false });
  installHttpBoundary(app, {
    routes, origins: { user: [origin], admin: [adminOrigin], target: origin },
    timeoutMs, logger: logs,
    ownerGuard: {
      // 기능 : 합성 자격의 거절 순서를 시험합니다.
      canActivate(context: ExecutionContext) {
        const req = context.switchToHttp().getRequest<Request>();
        order.push("guard");
        const { headers } = httpInput(req);
        return !headers.has("authorization") || headers.get("authorization") === "Bearer synthetic";
      },
    },
    manager: {
      // 기능 : 요청별 실제 예산의 개수와 객체 동일성을 확인합니다.
      startBudget(ms) {
        const budget = startRequestBudget(ms);
        budgets.add(budget);
        return budget;
      },
    },
  });
  const middleware = new RequestIdMiddleware();
  app.use(middleware.use.bind(middleware));
  await app.listen(0, "127.0.0.1");
  return { app, base: await app.getUrl(), order, events, budgets };
}

// 역할 : 해당 분기의 미관찰 결과만 표시하는 시험 오류입니다.
class Pending extends Error {}

// 역할 : 미등록 반환값으로 이어지는 소유자 매핑 실수를 재현합니다.
class UnsafeMapping extends Error {}
