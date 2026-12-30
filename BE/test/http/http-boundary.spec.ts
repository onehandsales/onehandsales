import { request, type IncomingHttpHeaders } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { Test } from "@nestjs/testing";
import { startRequestBudget } from "@/shared/infrastructure/prisma/prisma-transaction-scope";
import { installHttpBoundary, type HttpBoundaryOptions } from "@/shared/presentation/http/http-boundary";
import { adminOrigin, createIsolatedHttp, userOrigin as origin } from "./isolated-http";

const json = { origin, "content-type": "application/json" };
const auth = { origin, "idempotency-key": "90000000-0000-4000-8000-000000000009", authorization: "Bearer synthetic", "x-team-mode": "apply" };
const session = { "x-auth-context": "a".repeat(43), cookie: "session=valid" };
let server: Awaited<ReturnType<typeof createIsolatedHttp>>;

// 기능 : fetch가 합치는 헤더와 제한하는 GET 본문을 실제 HTTP로 직접 보냅니다.
function wire(method: string, path: string, headers: Record<string, string | readonly string[]>, ...chunks: (string | Buffer)[]) {
  return sendTo(server.base + path, method, headers, ...chunks);
}

// 기능 : 합성 서버마다 지정한 loopback 주소로 원시 요청을 보내고 전체 응답을 수집합니다.
function sendTo(url: string, method: string, headers: Record<string, string | readonly string[]>, ...chunks: (string | Buffer)[]) {
  return new Promise<{ status: number | undefined; headers: IncomingHttpHeaders; body: string }>((resolve, reject) => {
    const req = request(url, { method, headers: Object.fromEntries(Object.entries(headers).map(([key, value]) => [key, typeof value === "string" ? value : [...value]])), agent: false }, res => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", data => { body += data; });
      res.once("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
      res.once("error", reject);
    });
    req.once("error", reject);
    for (const chunk of chunks) req.write(chunk);
    req.end();
  });
}

beforeAll(async () => { server = await createIsolatedHttp(); });
afterAll(async () => server.app.close());
beforeEach(() => { server.order.length = 0; });

it.each([["{}", 400], ['{"v":0}', 201], ['{"v":false}', 201], ['{"v":null}', 400],
  ['{"v":"false"}', 400], ['{"v":0,"x":1}', 400]] as const)("Guard 이후 원시 타입 %s", async (body, status) => {
  const result = await wire("POST", "/api/probe", json, body);
  expect(result.status).toBe(status);
  expect(server.order).toEqual(status === 201 ? ["guard", "dto", "pipe", "write"] : ["guard", "dto"]);
  expect(result.headers["cache-control"]).toBe("no-store");
  expect(result.headers["x-content-type-options"]).toBe("nosniff");
});

it.each([
  ["POST", "/api/probe", { origin }, "", 400, "VALIDATION_FAILED"],
  ["POST", "/api/probe", { origin }, "{}", 415, "UNSUPPORTED_MEDIA_TYPE"],
  ["POST", "/api/probe", { ...json, "content-encoding": "gzip" }, "{}", 415, "UNSUPPORTED_MEDIA_TYPE"],
  ["POST", "/api/probe", { ...json, "content-type": "application/json;charset=utf-16" }, "{}", 415, "UNSUPPORTED_MEDIA_TYPE"],
  ["POST", "/api/probe", json, '{"v":0,"\\u0076":0}', 400, "VALIDATION_FAILED"],
  ["POST", "/api/probe", json, Buffer.from([255]), 400, "VALIDATION_FAILED"],
  ["POST", "/api/probe", json, ' ', 400, "VALIDATION_FAILED"],
  ["POST", "/api/probe", { ...json, "x-request-id": ["first", "second"] }, "{}", 400, "VALIDATION_FAILED"],
  ["POST", "/api/probe", { ...json, "x-request-id": "first,second" }, "{}", 400, "VALIDATION_FAILED"],
  ["GET", "/api/probe/read?v=x&%76=y", { origin }, "", 400, "VALIDATION_FAILED"],
  ["GET", "/api/probe/read?q=%FF", { origin }, "", 400, "VALIDATION_FAILED"],
  ["GET", "/api/probe/read", { origin, "content-length": "1" }, " ", 400, "VALIDATION_FAILED"],
  ["GET", "/api/probe/read", { origin, "x-purpose": "PRIVATE" }, "", 400, "VALIDATION_FAILED"],
  ["GET", "/api/probe/read", { origin, authorization: "Bearer PRIVATE" }, "", 400, "VALIDATION_FAILED"],
  ["GET", "/api/probe/read", { origin: adminOrigin }, "", 403, "FORBIDDEN"],
  ["GET", "/api/probe/read", { origin: [origin, origin] }, "", 403, "FORBIDDEN"],
  ["GET", "/api/probe/read", { origin: "null" }, "", 403, "FORBIDDEN"],
  ["GET", "/api/probe/read", {}, "", 403, "FORBIDDEN"],
  ["GET", "/api/PROBE/read", { origin }, "", 404, "NOT_FOUND"],
  ["GET", "/other", { origin }, "", 404, "NOT_FOUND"],
  ["PUT", "/api/probe", { origin }, "", 404, "NOT_FOUND"],
  ["DELETE", "/api/probe", { ...auth, "content-length": "1" }, " ", 400, "VALIDATION_FAILED"],
  ["DELETE", "/api/probe", { origin }, "", 401, "AUTH_REQUIRED"],
  ["DELETE", "/api/probe", { ...auth, authorization: ["Bearer a", "Bearer b"] }, "", 401, "AUTH_REQUIRED"],
  ["DELETE", "/api/probe", { ...auth, authorization: "Basic PRIVATE" }, "", 401, "AUTH_REQUIRED"],
  ["POST", "/api/probe/session", { origin: adminOrigin }, "", 401, "AUTH_REQUIRED"],
  ["POST", "/api/probe/session", { ...session, origin: adminOrigin }, "", 400, "InvalidRefreshOrigin"],
  ["POST", "/api/probe/session", { ...session, origin, cookie: "session=valid;session=valid" }, "", 401, "AUTH_REQUIRED"],
] as const)("Handler 도달 전 거절 %s %s %#", async (method, path, headers, body, status, error) => {
  const result = await wire(method, path, { ...headers }, body);
  expect(result.status).toBe(status);
  expect(JSON.parse(result.body)).toEqual({ statusCode: status, error });
  expect(result.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  expect(server.order).toEqual([]);
});

it("파싱 초기 실패도 새 ID 한 개와 허용 출처로만 노출한다", async () => {
  const id = "81000000-0000-4000-8000-000000000001";
  const before = server.events.length;
  const result = await wire("POST", "/api/probe", { ...json, "x-request-id": id }, "PRIVATE");
  expect(result.status).toBe(400);
  expect(result.headers["x-request-id"]).not.toBe(id);
  expect(result.headers["access-control-allow-origin"]).toBe(origin);
  expect(server.events.slice(before)).toHaveLength(1);
  expect(JSON.parse(server.events[before] ?? "")).toMatchObject({ eventKey: "onehand.http.rejected",
    requestId: result.headers["x-request-id"], stage: "input" });
});

it.each([63, 64, 65])("분할 전송 %i바이트", async length => {
  const response = await wire("POST", "/api/probe", json, '{"v":', '0}'.padEnd(length - 5));
  expect(response.status).toBe(length > 64 ? 413 : 201);
  if (length > 64) expect(JSON.parse(response.body).error).toBe("PAYLOAD_TOO_LARGE");
});

it("사전 요청에서 인증하지 않고 실제 요청에서 두 자격 혼입을 거부한다", async () => {
  const preflight = { origin, "access-control-request-method": "POST" };
  for (const names of ["", "X-Submission-Init, x-submission-proof, Content-Type"]) {
    const result = await wire("OPTIONS", "/api/probe", names ? { ...preflight, "access-control-request-headers": names } : preflight);
    expect(result.status).toBe(204);
    expect(result.headers.vary).toContain("Access-Control-Request-Headers");
    expect(result.headers["access-control-allow-headers"]).toBe(names ? names.toLowerCase() : undefined);
  }
  const result = await wire("POST", "/api/probe?mode=start", { ...json, "x-submission-init": "a", "x-submission-proof": "b" }, '{"v":0}');
  expect(result.status).toBe(400);
  expect(server.order).toEqual(["guard", "dto"]);
});

it.each([
  [{ origin }, 400],
  [{ origin, "access-control-request-method": "post" }, 403],
  [{ origin, "access-control-request-method": "POST", "access-control-request-headers": "a,,b" }, 400],
  [{ origin, "access-control-request-method": "POST", "access-control-request-headers": "X-Secret" }, 403],
  [{ origin: adminOrigin, "access-control-request-method": "POST" }, 403],
] as const)("거절한 OPTIONS에는 CORS 허용 없음 %#", async (headers, status) => {
  const response = await wire("OPTIONS", "/api/probe", headers);
  expect(response.status).toBe(status);
  expect(response.headers["access-control-allow-origin"]).toBeUndefined();
});
it("선행 401에도 허용된 include origin을 적용한다", async () => {
  const result = await wire("POST", "/api/probe/session", { origin });
  expect(result.status).toBe(401);
  expect(result.headers["access-control-allow-credentials"]).toBe("true");
  expect((await wire("POST", "/api/probe/session", { origin, ...session })).status).toBe(201);
});
it("GET 자동 HEAD는 열지 않고 204에서 본문 헤더를 보내지 않는다", async () => {
  expect((await wire("HEAD", "/api/probe/read", { origin })).status).toBe(404);
  const result = await wire("DELETE", "/api/probe", auth);
  expect(result.status).toBe(204);
  expect(result.body).toBe("");
  expect(result.headers["content-length"]).toBeUndefined();
  expect(result.headers["content-type"]).toBeUndefined();
});
it("응답 시작 뒤 예외는 본문을 추가하지 않고 중단한다", async () => {
  const before = server.events.length;
  await expect(wire("GET", "/api/probe/partial", { origin })).rejects.toThrow();
  await delay(20);
  expect(server.events.slice(before)).toHaveLength(1);
  expect(server.events[before]).toContain("onehand.http.interrupted");
});
it("알 수 없는 예외와 commit 불명은 다르고 민감한 원문은 없다", async () => {
  const result = await wire("GET", "/api/probe/error", { origin });
  expect(result.body).toBe('{"statusCode":500,"error":"INTERNAL_ERROR"}');
  const unknown = await wire("POST", "/api/probe?mode=unknown", json, '{"v":0}');
  expect(JSON.parse(unknown.body)).toEqual({ statusCode: 503, error: "RESULT_UNKNOWN" });
  expect(server.events.join("")).not.toMatch(/PRIVATE|Bearer|cookie|\/probe|[?]|synthetic|SQL|session=|stack/i);
});
it("느린 수신은 단일 예산으로 끊고 늦은 완료·송신 중 소진도 한 번만 끝낸다", async () => {
  const slow = await createIsolatedHttp(origin, 150);
  try {
    const responses = await Promise.all([
      fetch(slow.base + "/api/probe/slow", { headers: { origin } }),
      fetch(slow.base + "/api/probe?mode=slow", { method: "POST", headers: json, body: '{"v":0}' }),
      fetch(slow.base + "/api/probe/sending", { headers: { origin } }),
    ] as const);
    expect(await responses[0].json()).toEqual({ statusCode: 503, error: "READ_FAILED" });
    expect(await responses[1].json()).toEqual({ statusCode: 503, error: "RESULT_UNKNOWN" });
    await expect(responses[2].text()).rejects.toThrow();
    await delay(90);
    expect(slow.events).toHaveLength(3);
    expect(slow.budgets.size).toBe(3);
  } finally {
    await slow.app.close();
  }
});
it("분할 중 클라이언트가 닫으면 handler에 도달하지 않는다", async () => {
  const before = server.events.length;
  const req = request(server.base + "/api/probe", { method: "POST", headers: json });
  req.on("error", () => undefined);
  req.write("{");
  await delay(40);
  req.destroy();
  await delay(50);
  expect(server.order).toEqual([]);
  expect(server.events.slice(before)).toHaveLength(1);
  expect(server.events[before]).toContain("interrupted");
});

it("직렬화 도중 기한이 지났으면 성공 직전 다시 검사한다", async () => {
  const slow = await createIsolatedHttp(origin, 100);
  try {
    const result = await fetch(slow.base + "/api/probe/busy", { headers: { origin } });
    expect(result.status).toBe(503);
    expect(await result.json()).toEqual({ statusCode: 503, error: "READ_FAILED" });
    expect(slow.events).toHaveLength(1);
  } finally {
    await slow.app.close();
  }
});
it("선언 길이보다 적은 수신을 기다릴 때도 예산이 끝나고 추가 실행하지 않는다", async () => {
  const slow = await createIsolatedHttp(origin, 150);
  try {
    const status = await new Promise<number | undefined>((resolve, reject) => {
      const req = request(slow.base + "/api/probe", { method: "POST", headers: { ...json, "content-length": "50" } }, res => {
        res.resume();
        res.on("end", () => resolve(res.statusCode));
      });
      req.on("error", reject);
      req.write("{");
    });
    expect(status).toBe(503);
    expect(slow.order).toEqual([]);
    expect(slow.events).toHaveLength(1);
  } finally {
    await slow.app.close();
  }
});
it("허용한 출처의 Guard 거절은 DTO와 pipe보다 앞선다", async () => {
  const result = await wire("DELETE", "/api/probe", { ...auth, authorization: "Bearer revoked" });
  expect(JSON.parse(result.body)).toEqual({ statusCode: 403, error: "FORBIDDEN" });
  expect(server.order).toEqual(["guard"]);
});

it("해석 불가 segment도 허용 출처에서 안전한 오류와 ID를 읽을 수 있다", async () => {
  const result = await wire("GET", "/api/probe/%FF", { origin });
  expect(result.status).toBe(400);
  expect(result.headers["access-control-allow-origin"]).toBe(origin);
  expect(result.headers["x-request-id"]).toBeDefined();
  expect(server.order).toEqual([]);
});
it("결과 확인의 원 키를 생략하면 실행하지 않는다", async () => {
  const response = await wire("DELETE", "/api/probe", { origin, authorization: auth.authorization, "x-team-mode": "result" });
  expect(JSON.parse(response.body)).toEqual({ statusCode: 400, error: "VALIDATION_FAILED" });
  expect(server.order).toEqual(["guard"]);
});

it.each(["unmapped", "incomplete", "number", "root", "nested"])("잘못된 소유자 응답 %s는 고정 오류만 남긴다", async id => {
  const before = server.events.length;
  const result = await wire("GET", "/api/probe/" + id, { origin });
  expect(result.status).toBe(500);
  expect(JSON.parse(result.body)).toEqual({ statusCode: 500, error: "INTERNAL_ERROR" });
  expect(server.events.slice(before)).toHaveLength(1);
  expect(server.events.slice(before).join("")).not.toContain("PRIVATE");
});

it.each([
  ["/api/probe/%FF", {}],
  ["/api/probe/read", { authorization: "Bearer synthetic" }],
  ["/api/probe/read", { cookie: "session=valid" }],
  ["/api/probe/read", { "content-length": "1" }],
] as const)("형식 오류인 사전 요청은 허용 헤더를 남기지 않는다 %#", async (path, headers) => {
  const result = await wire("OPTIONS", path, { origin, "access-control-request-method": "GET", ...headers },
    "content-length" in headers ? "a" : "");
  expect(result.status).toBe(400);
  expect(result.headers["access-control-allow-origin"]).toBeUndefined();
  expect(result.headers["access-control-allow-methods"]).toBeUndefined();
  expect(server.order).toEqual([]);
});

it("대소문자와 끝 슬래시는 실제 Nest의 자동 별칭으로 열리지 않는다", async () => {
  for (const path of ["/api/Probe/read", "/api/probe/read/"]) {
    const result = await wire("GET", path, { origin });
    expect(result.status).toBe(404);
    expect(server.order).toEqual([]);
  }
});

it("Guard가 없거나 재설치·listen 뒤 설치를 시도하면 등록을 중단한다", async () => {
  const module = await Test.createTestingModule({}).compile();
  const app = module.createNestApplication({ bodyParser: false });
  const options: HttpBoundaryOptions = {
    timeoutMs: 1000, logger: { log: jest.fn(), warn: jest.fn(), error: jest.fn() },
    manager: { startBudget: startRequestBudget }, ownerGuard: { canActivate: () => true },
    origins: { target: origin, user: [origin], admin: [adminOrigin] }, routes: [],
  };
  try {
    const missing = { ...options };
    Reflect.deleteProperty(missing, "ownerGuard");
    expect(() => installHttpBoundary(app, missing)).toThrow("Invalid HTTP boundary configuration");
    expect(() => installHttpBoundary(server.app, options)).toThrow("Invalid HTTP boundary configuration");
    // 1. listen 이전이라도 초기화나 앞선 CORS·parser가 있으면 첫 진입을 보장할 수 없다.
    for (const mode of ["init", "cors", "default-parser", "automatic-cors"]) {
      const isolated = await Test.createTestingModule({}).compile();
      const other = isolated.createNestApplication({
        bodyParser: mode === "default-parser", cors: mode === "automatic-cors",
      });
      try {
        if (mode === "init") await other.init();
        if (mode === "cors") other.enableCors();
        expect(() => installHttpBoundary(other, options)).toThrow("Invalid HTTP boundary configuration");
      } finally {
        await other.close();
      }
    }
    // 2. 비어 있는 앱에 딱 한 번만 등록한다.
    installHttpBoundary(app, options);
    expect(() => installHttpBoundary(app, options)).toThrow("Invalid HTTP boundary configuration");
  } finally {
    await app.close();
  }
});

it("이름이 등록된 Admin 경로도 User 출처로는 열리지 않는다", async () => {
  const path = "/api/probe/admin/read";
  const denied = await wire("GET", path, { origin });
  expect(denied.status).toBe(403);
  expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  expect(server.order).toEqual([]);
  const accepted = await wire("GET", path, { origin: adminOrigin });
  expect(accepted.status).toBe(200);
  expect(accepted.headers["access-control-allow-origin"]).toBe(adminOrigin);
});

it("DTO 검사가 실행 종류를 빠뜨리면 handler에 도달하지 않는다", async () => {
  const result = await wire("GET", "/api/probe/unclassified", { origin });
  expect(result.status).toBe(500);
  expect(JSON.parse(result.body)).toEqual({ statusCode: 500, error: "INTERNAL_ERROR" });
  expect(server.order).toEqual(["guard", "dto"]);
});

it("Origin 없는 GET은 고정된 대상·실제 연결·같은 사이트 문맥을 모두 확인한다", async () => {
  const local = await createIsolatedHttp("http://test.invalid");
  // 기능 : 네트워크 연결은 항상 시험 loopback에만 열고 Host 입력을 바꿔 본다.
  async function get(headers: Record<string, string>) {
    return (await sendTo(local.base + "/api/probe/read", "GET", headers)).status;
  }
  try {
    const same = { host: "test.invalid", "sec-fetch-site": "same-origin" };
    expect(await get(same)).toBe(200);
    expect(await get({ ...same, host: "test.invalid:8000" })).toBe(403);
    expect(await get({ ...same, host: "other.invalid", "x-forwarded-host": "test.invalid" })).toBe(403);
    expect(await get({ ...same, "sec-fetch-site": "same-site" })).toBe(403);
    expect(local.order.filter(item => item === "read")).toHaveLength(1);
  } finally {
    await local.app.close();
  }
});

it("진단 기록이 실패해도 완료한 응답과 실행 횟수는 유지한다", async () => {
  const local = await createIsolatedHttp(origin, 1000, true);
  try {
    const response = await fetch(local.base + "/api/probe", { method: "POST", headers: json, body: '{"v":0}' });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
    expect(local.order.filter(item => item === "write")).toHaveLength(1);
    expect(local.events).toHaveLength(1);
  } finally {
    await local.app.close();
  }
});
