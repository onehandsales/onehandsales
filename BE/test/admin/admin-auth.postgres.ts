import { request } from "node:http";
import { account, adminOrigin, advance, openAdmin, prepareSession, u8 } from "./admin-fixture";
import { id, rejects } from "../credentials/fixture";
import * as protectedReads from "@/shared/infrastructure/prisma/prisma-protected-read";

let server: Awaited<ReturnType<typeof openAdmin>>;
beforeAll(async () => { server = await openAdmin(); }, 60000);
afterAll(async () => { await server?.close(); }, 30000);
afterEach(() => jest.restoreAllMocks());

// 기능 : Node가 자동 조합하기 전 단일·중복 원시 헤더를 실제 HTTP로 전달한다.
function call(headers: Record<string,string|string[]> = {}, method = "GET", path = "/admin/api/me", body = "") {
  return new Promise<{ status: number; headers: import("node:http").IncomingHttpHeaders; text: string }>((resolve,reject) => {
    const fields = { origin: adminOrigin, ...headers };
    const req = request(server.base+path,{ method, headers:fields, agent:false }, res => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", value => { text += value; });
      res.on("error",reject);
      res.on("end",() => resolve({status:res.statusCode!,headers:res.headers,text}));
    });
    if (headers.origin === "") req.removeHeader("origin");
    req.on("error",reject);
    req.end(body);
  });
}

// 기능 : 거절은 상태와 허용한 두 키만 비교한다. 입력과 자격 원문을 실패 출력에 넘기지 않는다.
async function denied(response: ReturnType<typeof call>, status: number, error: string) {
  const result = await response;
  expect(result.status).toBe(status);
  expect(JSON.parse(result.text)).toEqual({statusCode:status,error});
}

// 기능 : 각 시도의 합성 자격을 한 번만 요청에 바인딩한다.
function bearer(n = 8) { return { authorization: "Bearer "+server.token(n) }; }

test("A1 관리자 본인만 아홉 필드로 반환하며 세대·사건·조회 역할을 대조한다", async () => {
  const { db,reader,diagnostics,query,manager } = server;
  // 1. 실제 SQL 실행을 대체하지 않고 호출 문맥·주체·예산과 바인딩을 대조한다.
  const statements = jest.spyOn(protectedReads, "queryProtectedRead");
  const reads = jest.spyOn(manager, "runProtectedRead");
  const observe = jest.spyOn(query,"observe");
  const response = await call(bearer());
  expect(response.status).toBe(200);
  expect(JSON.parse(response.text)).toEqual({id:u8,externalAuthUserId:null,name:null,email:null,
    platformRole:"ADMIN",timeZone:"Asia/Seoul",preferredLocale:"ko-KR",countryCode:"KR",defaultCurrencyCode:"KRW"});
  expect(observe.mock.calls.map(v => v[3])).toEqual([false,true]);
  expect(observe.mock.calls[0]![0]).not.toBe(observe.mock.calls[1]![0]);
  expect(observe.mock.calls[0]![1].subject).toBe(observe.mock.calls[1]![1].subject);
  expect(reads.mock.calls).toHaveLength(2);
  expect(reads.mock.calls[0]![1]).toBe(reads.mock.calls[1]![1]);
  expect(statements.mock.calls).toHaveLength(2);
  for (const [index, [context, scope, sql]] of statements.mock.calls.entries()) {
    expect(context).toBe(observe.mock.calls[index]![0]);
    expect(scope).toBe(reads.mock.calls[index]![0]);
    expect(scope.phase).toBe("recheck");
    expect(sql.values).toEqual([index === 1, expect.any(Number), expect.any(Number), id("S",8), u8, 2]);
  }
  // 2. 실제 응답·로그와 연결별 최소 권한을 별도로 확인한다.
  expect(response.headers["cache-control"]).toBe("no-store");
  expect(response.headers["x-request-id"]).toMatch(/^[a-f0-9-]{36}$/);
  expect(response.headers["set-cookie"]).toBeUndefined();
  expect(response.headers["access-control-allow-credentials"]).toBeUndefined();
  expect(diagnostics().filter(row => row.requestId === response.headers["x-request-id"]))
    .toMatchObject([{eventKey:"auth.admin.me.verify",level:"log",code:"verified"},
      {eventKey:"onehand.http.completed",level:"log",status:200}]);
  expect(JSON.parse((await call(bearer(10))).text).externalAuthUserId).toBe("external11");
  await denied(call(bearer(9)),403,"ADMIN_FORBIDDEN");
  expect(diagnostics().slice(-2)).toMatchObject([
    {eventKey:"auth.admin.me.verify",level:"warn",code:"ADMIN_FORBIDDEN"},
    {eventKey:"onehand.http.rejected",level:"warn",status:403},
  ]);
  expect(await db.admin.$queryRaw`SELECT "loginVersion", "eventRevision"::int AS rev, kind::text
    FROM public."AuthSessionEvent" WHERE "sessionId"=${id("S",8)}::uuid ORDER BY "eventRevision"`)
    .toEqual([{loginVersion:1,rev:0,kind:"ISSUE"},{loginVersion:2,rev:1,kind:"LOGIN"}]);
  expect(await reader.$queryRaw`SELECT current_user::text AS who,
    has_sequence_privilege(current_user,'public."AuthIssueOrderSeq"','USAGE') AS consume,
    has_schema_privilege(current_user,'protected_api','USAGE') AS migrate`)
    .toEqual([{who:"oh_admin_reader",consume:false,migrate:false}]);
  await rejects(reader.$executeRaw`UPDATE public."User" SET "platformRole"='ADMIN' WHERE false`,"42501");
  await rejects(reader.$queryRaw`SELECT "refreshTokenHash" FROM public."AuthSession"`,"42501");
  await rejects(reader.$executeRaw`DELETE FROM public."AuthSessionEvent" WHERE false`,"42501");
});

test("A2 발급 근거·시각·귀속과 단일 자격을 검사한다",async () => {
  const {token} = server;
  expect((await call({authorization:"beARer "+token()})).status).toBe(200);
  const now = Math.floor(Date.now()/1000);
  for (const fields of [{loginVersion:0},{loginVersion:1},{loginVersion:undefined},{loginVersion:"2"},
    {loginVersion:2147483648},{sessionId:id("S",9)},{sub:account(9)},{sessionId:"bad"},{sub:"bad"},
    {exp:now},{exp:now-1},{exp:String(now+20)},{exp:undefined},{iat:now+10},{iat:undefined},
    {iss:"other"},{aud:"other"},{aud:["fixture-only","other"]}]) {
    await denied(call({authorization:"Bearer "+token(8,fields)}),401,"AUTH_REQUIRED");
  }
  for (const value of [token(8,{},"HS384"),token(8,{},"HS256",true),"mock-admin-web-access-token",token()+" x"]) {
    await denied(call({authorization:"Bearer "+value}),401,"AUTH_REQUIRED");
  }
  await denied(call({cookie:"ignored=private"}),401,"AUTH_REQUIRED");
  await denied(call({authorization:"Bearer "+token(9,{loginVersion:1})}),401,"AUTH_REQUIRED");
  await prepareSession(server.db,20,800);
  await server.db.admin.$queryRaw`SELECT 1 FROM pg_sleep(0.85)`;
  await denied(call(bearer(20)),401,"SESSION_EXPIRED");
});

test.each(["role","generation","revoke","SUSPENDED","DELETED","REPLACED"] as const)(
  "A3 Guard 통과 후 별도 연결에서 %s 확정을 기다려 최종 조회를 판정한다",async kind => {
    const n = 30 + ["role","generation","revoke","SUSPENDED","DELETED","REPLACED"].indexOf(kind);
    const { db,guard }=server;
    await prepareSession(db,n);
    const original = guard.canActivate.bind(guard);
    let committed = false;
    jest.spyOn(guard,"canActivate").mockImplementationOnce(async ctx => {
      await original(ctx);
      if (kind==="role") await db.locker.user.update({where:{id:account(n)},data:{platformRole:"USER"}});
      else if (kind==="generation") await advance(db,n,"LOGIN");
      else await advance(db,n,"REVOKE",kind==="revoke" ? undefined : kind);
      committed = true;
      return true;
    });
    await denied(call(bearer(n)),kind==="role" ? 403 : 401,kind==="role" ? "ADMIN_FORBIDDEN":"AUTH_REQUIRED");
    expect(committed).toBe(true);
  });

test("A3 합성 기기 교체는 애플리케이션 시계가 느려도 DB 생성 이후에 확정된다", async () => {
  const { db } = server;
  await prepareSession(db, 49);
  // 1. 호출자의 벽시계만 뒤로 두고 DB·실제 연결의 타이머는 유지한다.
  jest.useFakeTimers({ now: Date.now() - 60000, doNotFake: [
    "nextTick", "queueMicrotask", "setImmediate", "clearImmediate", "setInterval", "clearInterval",
    "setTimeout", "clearTimeout", "performance", "hrtime",
  ] });
  try {
    await advance(db, 49, "REVOKE", "REPLACED");
  } finally {
    jest.useRealTimers();
  }
  // 2. 교체 시각과 회수의 순서를 확인한 다음 실제 자격 판정을 대조한다.
  expect(await db.admin.$queryRaw`SELECT d.status::text AS device, s.status::text AS session,
    d."replacedAt">=d."createdAt" AND d."replacedAt">=s."revokedAt" AS ordered
    FROM public."AuthDevice" d JOIN public."AuthSession" s ON s."authDeviceId"=d.id
    WHERE d.id=${id("D",49)}::uuid`).toEqual([{ device:"REPLACED", session:"REVOKED", ordered:true }]);
  await denied(call(bearer(49)),401,"AUTH_REQUIRED");
});

test("A3 읽기 실패는 거절로 오인하지 않고 다음 요청에 연결을 반환한다",async () => {
  jest.spyOn(server.query,"observe").mockRejectedValueOnce(new Error("sensitive"));
  await denied(call(bearer()),503,"READ_FAILED");
  expect((await call(bearer())).status).toBe(200);
});

test("A3 최초 확인 뒤 확정된 본인 표시만 내보내고 최종 조회 장애는 503으로 닫는다", async () => {
  const { db, guard, query } = server;
  await prepareSession(db, 48);
  const authenticate = guard.canActivate.bind(guard);
  // 1. 계정과 역할은 유지한 채 다른 연결의 표시 변경을 확정한다.
  jest.spyOn(guard, "canActivate").mockImplementationOnce(async ctx => {
    await authenticate(ctx);
    await db.locker.user.update({ where: { id: account(48) }, data: { displayName: "after-guard" } });
    return true;
  });
  const result = await call(bearer(48));
  expect(result.status).toBe(200);
  expect(JSON.parse(result.text)).toMatchObject({ id: account(48), name: "after-guard" });
  // 2. 이전 조회에 성공해도 마지막 조회가 실패하면 과거 응답을 재사용하지 않는다.
  const observe = query.observe.bind(query);
  const reads = jest.spyOn(query, "observe").mockImplementationOnce(observe)
    .mockRejectedValueOnce(new Error("private"));
  await denied(call(bearer(48)), 503, "READ_FAILED");
  expect(reads.mock.calls.map(args => args[3])).toEqual([false, true]);
  expect((await call(bearer(48))).status).toBe(200);
});

test("A3 원인값 없는 조회 예외도 검증 성공으로 기록하지 않는다", async () => {
  jest.spyOn(server.verify, "current").mockRejectedValueOnce(undefined);
  const response = await call(bearer());
  expect(response.status).toBe(500);
  expect(JSON.parse(response.text)).toEqual({ statusCode: 500, error: "INTERNAL_ERROR" });
  const requestId = response.headers["x-request-id"];
  const records = server.diagnostics().filter(row => row.requestId === requestId);
  expect(records.map(row => [row.eventKey, row.code, row.level])).toEqual([
    ["auth.admin.me.verify", "INTERNAL_ERROR", "error"], ["onehand.http.failed", "INTERNAL_ERROR", "error"],
  ]);
});

test("A1·3 유효 세션의 정지 단독 확정은 거절되고 현재 읽기 주체는 원본을 변경할 수 없다", async () => {
  const { reader, db } = server;
  // 1. 정상 자격과 활성 부모를 함께 준비하고, 세션을 남긴 정지 시도 자체의 실패를 확인한다.
  await prepareSession(db, 47);
  await rejects(db.locker.$executeRaw`UPDATE public."User" SET status='SUSPENDED',
    "authCutoffOrder"=3 WHERE id=${account(47)}::uuid`, "P7521");
  expect((await call(bearer(47))).status).toBe(200);
  // 2. 조회자에게 사건 기록·발급·인증 자료 수정 권한이 없어야 한다.
  await rejects(reader.$executeRaw`INSERT INTO public."AuthSessionEvent" DEFAULT VALUES`, "42501");
  await rejects(reader.$queryRaw`SELECT nextval('public."AuthIssueOrderSeq"')`, "42501");
  await rejects(reader.$executeRaw`UPDATE public."AuthSession" SET "loginVersion"=3 WHERE false`, "42501");
  await rejects(reader.$executeRaw`DELETE FROM public."AuthDevice" WHERE false`, "42501");
});

test("A3 실제 HTTP 예산 종료와 연결 중단 뒤에는 새 최종 조회를 시작하지 않는다", async () => {
  const { verify, query, logs } = server;
  const original = verify.current.bind(verify);
  const reads = jest.spyOn(query,"observe");
  // 1. Guard 성공 후 신호를 받을 때까지 최종 조회를 보류한다.
  for (const disconnect of [false,true]) {
    let release!: () => void;
    const finished = new Promise<void>(resolve => { release = resolve; });
    let close: (() => void) | undefined;
    const from = logs.length;
    reads.mockClear();
    jest.spyOn(verify,"current").mockImplementationOnce(async attempt => {
      await new Promise<void>(resolve => {
        attempt.signal.addEventListener("abort", () => resolve(), {once:true});
        close?.();
      });
      try { return await original(attempt); } finally { release(); }
    });
    // 2. 서버 예산과 클라이언트 중단을 서로 다른 사건으로 대조한다.
    if (disconnect) {
      const req = request(server.base+"/admin/api/me",{headers:{origin:adminOrigin,...bearer()}, agent:false});
      close = () => req.destroy();
      await new Promise<void>((resolve,reject) => {
        req.on("error",() => resolve());
        req.on("response",() => reject(Error("Unexpected reply")));
        req.end();
      });
    } else await denied(call(bearer()),503,"READ_FAILED");
    await finished;
    expect(reads.mock.calls.map(args => args[3])).toEqual([false]);
    expect(logs.slice(from).map(line => JSON.parse(line).eventKey).filter(key => key.startsWith("onehand.http.")))
      .toEqual([disconnect ? "onehand.http.interrupted" : "onehand.http.failed"]);
  }
  expect((await call(bearer())).status).toBe(200);
}, 15000);

test("A4 출처·사전 요청과 구 GET 표기의 한정 호환을 판정한다",async () => {
  const pre = {"access-control-request-method":"GET","access-control-request-headers":"Authorization, Content-Type"};
  const spy = jest.spyOn(server.query,"observe");
  const allow = await call(pre,"OPTIONS");
  expect(allow.status).toBe(204);
  expect(allow.text).toBe("");
  expect(allow.headers["access-control-allow-headers"]).toBe("authorization, content-type");
  await denied(call({...pre,"access-control-request-headers":"X-Workspace-Membership"},"OPTIONS"),403,"FORBIDDEN");
  for (const origin of ["null","http://127.0.0.1:23109","https://127.0.0.1:23108"]) {
    await denied(call({origin,authorization:"bad"}),403,"FORBIDDEN");
  }
  expect(spy).not.toHaveBeenCalled();
  await denied(call({origin:"",...bearer()}),403,"FORBIDDEN");
  expect((await call({origin:"","sec-fetch-site":"same-origin",...bearer()})).status).toBe(200);
  await denied(call({origin:"","sec-fetch-site":"same-origin",host:"other.invalid",...bearer()}),403,"FORBIDDEN");
  const json = {"content-type":"application/json; charset=UTF-8"};
  expect((await call({...bearer(),...json})).status).toBe(200);
  await denied(call({"content-type":"text/plain"}),415,"UNSUPPORTED_MEDIA_TYPE");
  await denied(call({"content-type":"text/plain","content-length":"1"},"GET","/admin/api/me"," "),400,"VALIDATION_FAILED");
  await denied(call({"content-encoding":"identity"}),400,"VALIDATION_FAILED");
  const duplicate = {authorization:["Bearer a","Bearer b"]};
  const extra = {"x-workspace-membership":"unexpected"};
  await denied(call({...extra,...duplicate}),401,"AUTH_REQUIRED");
  await denied(call({...duplicate,...extra}),401,"AUTH_REQUIRED");
  await denied(call(extra),400,"VALIDATION_FAILED");
  await denied(call({},"GET","/admin/api/me?a=1&%61=2"),400,"VALIDATION_FAILED");
  await denied(call({},"GET","/admin/api/me?a=1"),401,"AUTH_REQUIRED");
  await denied(call(bearer(),"GET","/admin/api/me?a=1"),400,"VALIDATION_FAILED");
  for (const path of ["/admin/api/me/","/Admin/api/me","/api/me"]) await denied(call({},"GET",path),404,"NOT_FOUND");
  expect(await call({},"HEAD")).toMatchObject({status:404,text:""});
  expect((await call({})).headers["access-control-allow-origin"]).toBe(adminOrigin);
  expect(server.logs.join("")).not.toMatch(/external11|private|sensitive|Bearer|fixture@|\/admin|eyJ/);
});

test("A3·5 UTF-8 성공 한도와 첫 헤더 직전 검사, 응답 종료 한 건을 확인한다",async () => {
  const {db,verify,logs} = server;
  await prepareSession(db,45);
  const original = verify.current.bind(verify);
  const empty = await call(bearer(45));
  const room = 65536 - Buffer.byteLength(empty.text) + 2;
  for (const delta of [-1,0,1]) {
    await db.locker.user.update({where:{id:account(45)},data:{displayName:"한"+"a".repeat(room+delta-3)}});
    if (delta===1) await denied(call(bearer(45)),500,"INTERNAL_ERROR");
    else {
      const response = await call(bearer(45));
      expect(response.status).toBe(200);
      expect(Buffer.byteLength(response.text)).toBe(65536+delta);
    }
  }
  jest.spyOn(verify,"current").mockImplementationOnce(async attempt => {
    const result = await original(attempt);
    // 직렬화 중 시계 경계가 지난 상황을 실제 송신 직전 검사에 넣는다.
    return {
      ...result,
      // 기능 : 송신 검사 한 번에만 만료 시각을 적용하고 즉시 복구한다.
      beforeSend() {
        const clock = jest.spyOn(Date,"now").mockReturnValue(attempt.session.expires);
        try { result.beforeSend(); } finally { clock.mockRestore(); }
      },
    };
  });
  const rejected = await call(bearer());
  expect(JSON.parse(rejected.text)).toEqual({statusCode:401,error:"AUTH_REQUIRED"});
  expect(rejected.status).toBe(401);
  expect(logs.filter(l => l.includes(rejected.headers["x-request-id"] as string) && l.includes("onehand.http."))).toHaveLength(1);
});
