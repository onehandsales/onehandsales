import { randomUUID } from "node:crypto";
import { tap } from "rxjs";
import { HttpException, type CanActivate, type INestApplication } from "@nestjs/common";
import type { Request, Response, NextFunction } from "express";
import type { ApplicationLogger } from "@/shared/application/ports/application-logger.port";
import { ChangeCommitUnknown, type ProtectedTransactionManager, type RequestTimeBudget } from "@/shared/application/ports/transaction-manager.port";
import { HttpFailure, trustedId, type HttpInput, type HttpRoute, type HttpErrorResponse } from "./http-contract";
import { parsePath, parseQuery, readBody } from "./http-input";
import { checkOrigin, collectFields, resolveMethod, type HttpOrigins } from "./http-origin";

// 역할 : 전용 Nest 앱이 명시적으로 주입한 전송 정책입니다. 업무 앱에는 자동 등록하지 않습니다.
export type HttpBoundaryOptions = {
  readonly routes: readonly HttpRoute[];
  readonly origins: HttpOrigins;
  readonly logger: ApplicationLogger;
  readonly ownerGuard: CanActivate;
  readonly manager: Pick<ProtectedTransactionManager, "startBudget">;
  readonly timeoutMs: number;
  readonly trustedPredecessor?: (request: Request) => boolean;
};

// 역할 : 현재 전송만 소유하는 문맥입니다. 요청 원문과 오류 객체는 로그에 전달하지 않습니다.
type Exchange = {
  budget: RequestTimeBudget;
  controller: AbortController;
  stage: "origin" | "input" | "guard" | "dto" | "handler" | "response";
  route?: HttpRoute;
  input?: HttpInput;
  effect?: "read" | "change";
  failure?: string;
};

const active = new WeakMap<Request, Exchange>();

// 기능 : 처리 시한 초과와 확정 여부 불명을 구별합니다.
function expired(state: Exchange) {
  return new HttpFailure(state.effect === "change" ? "RESULT_UNKNOWN" : "READ_FAILED");
}

// 기능 : 비동기 경계 다음에도 같은 예산으로 새 작업을 시작할 수 있는지 확인합니다.
function current(req: Request) {
  const state = active.get(req);
  if (!state || state.controller.signal.aborted) throw new HttpFailure("INTERNAL_ERROR");
  try {
    state.budget.remainingMs();
  } catch {
    throw expired(state);
  }
  return state;
}

// 기능 : Guard와 소유 모듈이 같은 요청의 원시 검증 결과와 예산을 받습니다.
export function httpInput(req: Request): HttpInput {
  const input = current(req).input;
  if (!input) throw new HttpFailure("INTERNAL_ERROR");
  return input;
}

// 기능 : 허용된 형식만 직렬화하고 첫 바이트를 보내기 직전에 남은 시간을 다시 확인합니다.
export function sendHttpReply(res: Response, status: 200 | 201 | 202 | 204, body?: unknown,
  beforeSend?: () => void): void {
  const state = current(res.req);
  const route = state.route;
  const kind = route?.success[status];
  if (!route || !kind || res.headersSent || res.writableEnded) throw new HttpFailure("INTERNAL_ERROR");
  state.stage = "response";
  if (kind === "empty") {
    if (status !== 204 || body !== undefined) throw new HttpFailure("INTERNAL_ERROR");
    res.removeHeader("Content-Type");
    res.removeHeader("Content-Length");
    res.status(204).end();
    return;
  }
  if (status === 204 || (kind === "binary" ? !Buffer.isBuffer(body) || !res.hasHeader("Content-Type") :
    !body || typeof body !== "object" || Buffer.isBuffer(body))) throw new HttpFailure("INTERNAL_ERROR");
  const bytes = kind === "binary" && Buffer.isBuffer(body) ? body : encodeJson(body);
  if (bytes.length > route.responseBytes) throw new HttpFailure("INTERNAL_ERROR");
  current(res.req);
  // 직렬화 도중 끝난 검증 기한을 첫 헤더 확정 전에 소유자가 대조한다.
  if (route.legacyAdminMedia && !beforeSend) throw new HttpFailure("INTERNAL_ERROR");
  beforeSend?.();
  current(res.req);
  if (kind === "json") res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Length", bytes.length);
  res.status(status).end(bytes);
}

// 기능 : 서버가 잘못 만든 숫자나 변형된 최상위 값을 성공 DTO로 내보내지 않습니다.
function encodeJson(body: unknown): Buffer {
  // 1. 직렬화 시 null 대체·필드 삭제 또는 정밀도 손실이 일어나는 값을 거절한다.
  const raw = JSON.stringify(body, function checkValue(this: object, key, value: unknown) {
    const property = Object.getOwnPropertyDescriptor(this, key);
    if (!property || !("value" in property) || !Object.is(property.value, value)) throw new HttpFailure("INTERNAL_ERROR");
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const prototype = Object.getPrototypeOf(value);
      if (prototype !== null && prototype !== Object.prototype) throw new HttpFailure("INTERNAL_ERROR");
    }
    if (key === "__proto__" || key === "prototype" || key === "constructor" ||
        typeof value === "number" && (!Number.isSafeInteger(value) || Object.is(value, -0)) ||
        value === undefined || typeof value === "function" || typeof value === "symbol") {
      throw new HttpFailure("INTERNAL_ERROR");
    }
    return value;
  });
  // 2. toJSON 적용 후에도 객체나 목록인 경우에만 전송한다.
  if (!raw || (raw[0] !== "{" && raw[0] !== "[")) throw new HttpFailure("INTERNAL_ERROR");
  return Buffer.from(raw);
}

// 기능 : 미등록 오류의 본문과 메시지를 버리고 검증된 업무 매핑 또는 고정 오류만 사용합니다.
function safeError(error: unknown, state: Exchange): HttpErrorResponse {
  if (error instanceof HttpFailure) return error.response();
  if (error instanceof ChangeCommitUnknown) return new HttpFailure("RESULT_UNKNOWN").response();
  if (state.input && state.route?.mapError) {
    try {
      const mapped = state.route.mapError(error);
      if (mapped) {
        // 1. 업무 오류와 실제 입력을 섞은 매핑은 응답·종료 로그 모두에서 버린다.
        const allowed = state.route.errors?.find(rule => rule.statusCode === mapped.statusCode &&
          rule.error === mapped.error && rule.field === mapped.field && rule.retryable === mapped.retryable);
        if (!allowed) return new HttpFailure("INTERNAL_ERROR").response();
        // 2. 매핑 객체의 추가 필드나 toJSON을 실행하지 않고 고정된 공개 필드만 복사한다.
        const { statusCode, error: code, field, retryable } = allowed;
        return { statusCode, error: code, ...(field === undefined ? {} : { field }),
          ...(retryable === undefined ? {} : { retryable }) };
      }
    } catch {
      return new HttpFailure("INTERNAL_ERROR").response();
    }
  }
  if (error instanceof HttpException) {
    switch (error.getStatus()) {
      case 400: return new HttpFailure().response();
      case 401: return new HttpFailure("AUTH_REQUIRED").response();
      case 403: return new HttpFailure("FORBIDDEN").response();
      case 404: return new HttpFailure("NOT_FOUND").response();
    }
  }
  return new HttpFailure("INTERNAL_ERROR").response();
}

// 기능 : parser 이전과 Nest filter에서 같은 단일 오류 응답을 사용합니다.
function reject(res: Response, error: unknown): void {
  const state = active.get(res.req);
  if (!state || res.destroyed || res.writableEnded) return;
  if (res.headersSent) {
    res.destroy();
    return;
  }
  if (res.req.method === "OPTIONS") {
    for (const name of ["Origin", "Methods", "Headers", "Credentials"]) res.removeHeader("Access-Control-Allow-" + name);
  }
  const failure = safeError(error, state);
  state.failure = failure.error;
  if (!res.req.complete || !res.req.readableEnded) res.setHeader("Connection", "close");
  for (const header of state.route?.expose ?? []) res.removeHeader(header);
  res.removeHeader("Content-Length");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.status(failure.statusCode).end(JSON.stringify(failure));
  state.controller.abort();
}

// 기능 : 앱 최초 수신 시 관측을 시작하고 finish·close·중단 중 한 번만 종료합니다.
function begin(req: Request, res: Response, options: HttpBoundaryOptions, fields: Map<string, string[]>) {
  const start = performance.now();
  const budget = options.manager.startBudget(options.timeoutMs);
  const state: Exchange = { budget, controller: new AbortController(), stage: "origin" };
  active.set(req, state);
  let trusted = false;
  try {
    trusted = options.trustedPredecessor?.(req) === true;
  } catch {
    // 신뢰 판정이 불가능하면 외부 요청 ID를 이어받지 않는다.
  }
  const requestId = trustedId(fields, trusted) ?? randomUUID();
  Object.assign(req, { requestId });
  res.setHeader("X-Request-Id", requestId);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const timer = setTimeout(() => {
    if (res.headersSent && !res.writableFinished) res.destroy();
    else reject(res, expired(state));
  }, Math.max(1, Math.ceil(options.timeoutMs - (performance.now() - start))));
  // 기능 : 연결 종료 후 타이머·수신 대기를 해제하며 진단 실패로 업무를 다시 실행하지 않습니다.
  function finish() {
    if (!active.delete(req)) return;
    clearTimeout(timer);
    state.controller.abort();
    const status = res.headersSent ? res.statusCode : undefined;
    const event = !res.writableFinished || !status ? "interrupted" : status >= 500 ? "failed" :
      status >= 400 ? "rejected" : "completed";
    const level = event === "completed" ? "log" : event === "failed" ? "error" : "warn";
    try {
      options.logger[level](JSON.stringify({
        eventKey: "onehand.http." + event, requestId, module: "http",
        route: state.route?.code ?? "unregistered", method: req.method === "OPTIONS" ? "OPTIONS" : state.route?.method,
        status, code: state.failure, stage: state.stage, elapsedMs: Math.floor(performance.now() - start),
      }));
    } catch {
      // 종료 관측 실패는 이미 전송한 결과를 바꾸지 않는다.
    }
  }
  res.once("finish", finish).once("close", finish);
  req.once("aborted", finish);
  return state;
}

// 기능 : 외피·사전 요청·수신 검사를 Nest의 Guard와 DTO 변환 앞에서 끝냅니다.
async function receive(req: Request, res: Response, next: NextFunction, options: HttpBoundaryOptions) {
  const fields = collectFields(req.rawHeaders);
  const state = begin(req, res, options, fields);
  try {
    // 1. 정확한 method와 경로 틀 하나만 선택한다. 자동 HEAD·접미 슬래시·중복 등록은 열지 않는다.
    const raw = req.originalUrl.split("?", 1)[0]?.slice(1).split("/");
    if (req.method === "OPTIONS") res.vary("Origin").vary("Access-Control-Request-Method").vary("Access-Control-Request-Headers");
    const method = resolveMethod(req.method, fields);
    const matches = options.routes.filter(route => {
      const parts = route.path.slice(1).split("/");
      return route.method === method && raw?.length === parts.length &&
        parts.every((part, i) => part.startsWith(":") || part === raw?.[i]);
    });
    const route = matches[0];
    if (!route || matches.length !== 1) throw new HttpFailure(req.method === "OPTIONS" ? "FORBIDDEN" : "NOT_FOUND");
    state.route = route;
    const selected = checkOrigin(req, res, fields, route, options.origins);
    if (!selected) {
      current(req);
      res.status(204).end();
      return;
    }
    // 2. 실제 바이트를 제한하고 객체화 전 중복·손실을 검사한다.
    state.stage = "input";
    current(req);
    if (req.readableEnded || req.body !== undefined) throw new HttpFailure("INTERNAL_ERROR");
    const body = await readBody(req, route, state.controller.signal);
    current(req);
    state.input = {
      ...selected, path: parsePath(req.originalUrl), query: parseQuery(req.originalUrl), body,
      requestId: String(res.getHeader("X-Request-Id")), budget: state.budget, signal: state.controller.signal,
    };
    state.stage = "guard";
    next();
  } catch (error) {
    reject(res, error);
  }
}

// 기능 : bodyParser를 끈 격리 앱에 listen 이전 소유 Guard와 함께 한 번 등록합니다.
export function installHttpBoundary(app: INestApplication, options: HttpBoundaryOptions): void {
  // 1. 한도·출처가 준비되지 않았다면 경로를 열지 않는다.
  const { origins, timeoutMs } = options;
  // Nest 11의 Express 5에는 기본 요청·응답 hook 한 개가 먼저 있다.
  // CORS·parser·라우트·기존 경계가 등록된 앱이나 순서를 확인할 수 없는 버전은 열지 않는다.
  const adapter = app.getHttpAdapter();
  // init 시점에 나중에 붙는 parser·CORS 옵션까지 확인한다. 버전 갱신 시 조립 시험을 함께 수행한다.
  const bootstrap: unknown = Reflect.get(app, "appOptions");
  if (!bootstrap || typeof bootstrap !== "object" || !("bodyParser" in bootstrap) ||
    bootstrap.bodyParser !== false || ("cors" in bootstrap && bootstrap.cors) ||
    adapter.getType() !== "express" || adapter.getInstance().router?.stack?.length !== 1 ||
    app.getHttpServer()?.listening ||
    typeof options.ownerGuard?.canActivate !== "function" || typeof options.manager?.startBudget !== "function" ||
    ![origins.target, ...origins.user, ...origins.admin].every(value =>
    /^https?:\/\//.test(value) && new URL(value).origin === value) ||
    !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647 ||
    options.routes.some(route => !/^\/(?:[a-zA-Z0-9_-]+|:[a-zA-Z][a-zA-Z0-9_]*)(?:\/:?[a-zA-Z0-9_-]+)*$/.test(route.path) ||
      !/^[a-zA-Z0-9_.-]+$/.test(route.code) || typeof route.validate !== "function" ||
      !["GET", "POST", "PUT", "PATCH", "DELETE"].includes(route.method) ||
      !["user", "admin"].includes(route.audience) || !["omit", "include"].includes(route.credentials) ||
      // 격리 AUTH-08만 구 매체 표기를 받는다. 이 한도와 출처 순서를 다른 경로의 기본값으로 쓰지 않는다.
      (route.legacyAdminMedia !== undefined && (route.legacyAdminMedia !== true ||
        timeoutMs !== 5000 || route.responseBytes !== 65536 || route.beforeOrigin !== undefined ||
        route.originError !== undefined || route.expose?.length ||
        route.method !== "GET" || route.path !== "/admin/api/me" || route.audience !== "admin" ||
        route.credentials !== "omit" || route.bearer !== "required" || route.headers.length !== 0 ||
        route.success[200] !== "json" || Object.keys(route.success).length !== 1)) ||
      (route.cookies?.length && route.credentials !== "include") ||
      !Object.keys(route.success).length || Object.entries(route.success).some(([status, format]) =>
        status === "204" ? format !== "empty" : !["200", "201", "202"].includes(status) ||
          (format !== "json" && format !== "binary")) ||
      route.errors?.some(error => !Number.isInteger(error.statusCode) || error.statusCode < 400 || error.statusCode > 599 ||
        !/^[A-Za-z][A-Za-z0-9_]*$/.test(error.error)) ||
      route.headers.some(name => !/^(x-[a-z0-9-]+|idempotency-key)$/.test(name)) ||
      !Number.isSafeInteger(route.responseBytes) ||
      route.responseBytes <= 0 || (route.jsonBytes !== undefined &&
        (!Number.isSafeInteger(route.jsonBytes) || route.jsonBytes <= 0 || route.method === "GET" || route.method === "DELETE")))) {
    throw new Error("Invalid HTTP boundary configuration");
  }
  app.use((req: Request, res: Response, next: NextFunction) => receive(req, res, next, options));
  // 2. Nest에서 실제 선택된 경로와 Bearer 외형을 확인한 후 업무 인증 Guard에 맡긴다.
  app.useGlobalGuards({
    // 기능 : 선택된 Nest 경로와 단일 자격 형식을 대조합니다.
    canActivate(context) {
      const req = context.switchToHttp().getRequest<Request>();
      const route = current(req).route;
      if (!route || req.route?.path !== route.path) throw new HttpFailure("NOT_FOUND");
      const authorization = httpInput(req).headers.get("authorization");
      if ((route.bearer === "required" || authorization !== undefined) &&
          !/^Bearer [A-Za-z0-9._~+/-]+=*$/i.test(authorization ?? "")) throw new HttpFailure("AUTH_REQUIRED");
      return true;
    },
  }, options.ownerGuard);
  // 3. 인증 다음 한 번에 분기와 입력을 검사한다. 소유 handler는 @Res와 sendHttpReply를 사용한다.
  app.useGlobalInterceptors({
    // 기능 : Guard 승인 뒤 단일 순서로 DTO를 검증하고 실행 직전의 잔여를 대조합니다.
    intercept(context, next) {
      const req = context.switchToHttp().getRequest<Request>();
      const state = current(req);
      state.stage = "dto";
      if (!state.route) throw new HttpFailure("NOT_FOUND");
      state.effect = state.route.validate(httpInput(req));
      if (state.effect !== "read" && state.effect !== "change") throw new HttpFailure("INTERNAL_ERROR");
      current(req);
      state.stage = "handler";
      return next.handle().pipe(tap(() => {
        // 일반 반환값을 Nest가 자동 송신하면 크기·상태·최종 시한 검사를 건너뛴다.
        const res = context.switchToHttp().getResponse<Response>();
        if (!res.writableEnded && !res.destroyed) throw new HttpFailure("INTERNAL_ERROR");
      }));
    },
  });
  app.useGlobalFilters({
    // 기능 : Guard·pipe·handler 실패에 원시 수신과 같은 오류 경계를 적용합니다.
    catch(error: unknown, host) {
      reject(host.switchToHttp().getResponse<Response>(), error);
    },
  });
}
