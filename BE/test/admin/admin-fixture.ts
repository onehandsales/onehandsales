import { createHmac, randomBytes } from "node:crypto";
import { Test } from "@nestjs/testing";
import { type INestApplication } from "@nestjs/common";
import { PrismaTransactionManager } from "@/shared/infrastructure/prisma/prisma-transaction-manager";
import { installHttpBoundary } from "@/shared/presentation/http/http-boundary";
import { VerifyAdminUseCase } from "@/modules/auth/application/use-cases/verify-admin.use-case";
import { JoseAdminTokenVerifier } from "@/modules/auth/infrastructure/security/jose-admin-token-verifier.adapter";
import { PrismaAdminIdentityQuery } from "@/modules/auth/infrastructure/persistence/prisma-admin-identity.query";
import {
  AdminVerificationController, AdminVerificationGuard, adminVerificationRoute,
} from "@/modules/auth/presentation/http/admin-verification.controller";
import { id, open, proof, run, seed, type Fixture } from "../credentials/fixture";
import { capture } from "../credentials/prisma-inventory";

export const adminOrigin = "http://127.0.0.1:23108";
export const u8 = "10000000-0000-4000-8000-000000000008";
const issuer = "isolated-admin";
const audience = "fixture-only";

// 기능 : 같은 행을 가리키는 표본의 사용자·기기·세션 식별자를 정한다.
export function account(n: number) {
  return n === 8 ? u8 : id("U", n);
}

// 기능 : 합성 보안 사건을 원본 판과 같은 transaction에 저장한다.
export async function advance(db: Fixture, n: number, kind: "LOGIN" | "REVOKE", parent?: "SUSPENDED" | "DELETED" | "REPLACED") {
  await db.locker.$transaction(async tx => {
    // 1. 동시 변경 전용 연결에서 실제 원본과 사건을 함께 확정한다.
    const changes = await tx.$executeRaw`UPDATE public."AuthSession"
      SET status=${kind === "LOGIN" ? "ACTIVE" : "REVOKED"}::public."AuthSessionStatus",
      "loginVersion"="loginVersion"+${kind === "LOGIN" ? 1 : 0}::int,"eventRevision"="eventRevision"+1,
      "refreshTokenHash"=${kind === "LOGIN" ? randomBytes(32).toString("hex") : null},
      "revokedAt"=CASE WHEN ${kind === "REVOKE"} THEN clock_timestamp() END, "updatedAt"=clock_timestamp()
      WHERE id=${id("S",n)}::uuid AND status='ACTIVE'`;
    if (changes !== 1) throw Error("Unexpected transition count");
    await tx.$executeRaw`INSERT INTO public."AuthSessionEvent"
      SELECT id,"eventRevision","loginVersion",${kind}::public."AuthSessionEventKind",status,"updatedAt"
      FROM public."AuthSession" WHERE id=${id("S",n)}::uuid`;
    // 2. 비교할 부모 상태는 실제 회수와 같은 확정점에서 바꾼다.
    if (parent === "REPLACED") {
      // 생성·회수와 같은 DB 시계로 교체를 기록해 호출자의 시계 오차가 개입하지 않게 한다.
      const replaced = await tx.$executeRaw`UPDATE public."AuthDevice"
        SET status='REPLACED', "replacedAt"=clock_timestamp(), "updatedAt"=clock_timestamp()
        WHERE id=${id("D",n)}::uuid AND "userId"=${account(n)}::uuid AND status='ACTIVE'`;
      if (replaced !== 1) throw Error("Unexpected device count");
    } else if (parent) await tx.$executeRaw`UPDATE public."User" SET status=${parent}::public."UserStatus",
      "authCutoffOrder"=3, "deletedAt"=CASE WHEN ${parent === "DELETED"} THEN clock_timestamp() END
      WHERE id=${account(n)}::uuid`;
  });
}

// 기능 : 신규 격리본에서만 활성 기기와 두 번의 확정으로 세대 2를 준비한다.
export async function prepareSession(db: Fixture, n: number, expiryMs = 600000) {
  const user = account(n);
  if (n !== 10) await db.admin.user.create({ data: { id: user, platformRole: n === 9 ? "USER" : "ADMIN" } });
  await db.admin.$executeRaw`INSERT INTO public."AuthDevice"
    (id,"userId","deviceSlot","deviceIdHash","lastAuthOrder","updatedAt")
    VALUES (${id("D",n)}::uuid,${user}::uuid,'MOBILE',${randomBytes(32).toString("hex")},2,clock_timestamp())`;
  await db.admin.$transaction(async tx => {
    await tx.$executeRaw`INSERT INTO public."AuthSession"
      (id,"userId","authDeviceId","loginVersion","refreshTokenHash","expiresAt","updatedAt")
      VALUES (${id("S",n)}::uuid,${user}::uuid,${id("D",n)}::uuid,1,${randomBytes(32).toString("hex")},
        clock_timestamp()+${expiryMs}::int * interval '1 ms',clock_timestamp())`;
    await tx.$executeRaw`INSERT INTO public."AuthSessionEvent" SELECT id,0,1,'ISSUE',status,"updatedAt"
      FROM public."AuthSession" WHERE id=${id("S",n)}::uuid`;
  });
  await advance(db, n, "LOGIN");
}

// 기능 : 동률 외부 연결을 동결 전에 역순으로 만들고 이행과 읽기 권한을 분리한다.
async function prepare(db: Fixture) {
  const { admin, stage } = db;
  await seed(admin, 10, "empty");
  const known = proof(10);
  for (const n of [12,11]) {
    await admin.userOAuthAccount.create({ data: { id: id("O",n), userId: account(10), provider: "GOOGLE",
      providerUserId: "external"+n, createdAt: new Date("2020-01-01T00:00:00Z") } });
    known.links.push({ id: id("O",n), provider:"GOOGLE", stored:"external"+n,
      issuer:"synthetic",tenant:"none",subject:"external"+n });
  }
  await admin.user.update({ where: { id: account(10) }, data: { platformRole:"ADMIN" } });
  stage("expand");
  stage("freeze");
  await capture(admin, run, [known]);
  await db.apply(10);
  stage("finish");
  for (const n of [8,9,10]) await prepareSession(db,n);
  await admin.$executeRaw`INSERT INTO public."Workspace"(id,name,kind,"updatedAt")
    VALUES (${id("W",9)}::uuid,'fixture','PERSONAL',now())`;
  await admin.$executeRaw`INSERT INTO public."WorkspaceMember"(id,"workspaceId","userId",role,"updatedAt")
    VALUES (${id("M",9)}::uuid,${id("W",9)}::uuid,${account(9)}::uuid,'OWNER',now())`;
  return db.adminReader();
}

// 기능 : 임의 포트의 독립 Nest 앱에 실제 검증기와 제한된 조회 연결만 조립합니다.
export async function openAdmin(origin = adminOrigin) {
  const db = await open();
  let app: INestApplication | undefined;
  // 기능 : HTTP를 먼저 닫고 클러스터를 반드시 정리한다.
  async function close() {
    try { await app?.close(); } finally { await db.close(); }
  }
  try {
    const reader = await prepare(db);
    const key = randomBytes(32);
    const manager = new PrismaTransactionManager(reader);
    const query = new PrismaAdminIdentityQuery();
    const verify = new VerifyAdminUseCase(new JoseAdminTokenVerifier(key,issuer,audience),query,manager);
    const logs: string[] = [];
    const levels: string[] = [];
    // 기능 : 민감정보 검사용 출력 원문을 다시 직렬화하지 않고 실제 로그 수준을 대조한다.
    function record(level: "log" | "warn" | "error", message: string) {
      logs.push(message);
      levels.push(level);
    }
    // 기능 : 요청별 결과를 검산할 때만 기록 순서로 진단 수준을 결합한다.
    function diagnostics() {
      return logs.map((line, index) => ({ ...JSON.parse(line), level: levels[index] }));
    }
    const logger = { log: record.bind(null, "log"), warn: record.bind(null, "warn"), error: record.bind(null, "error") };
    const guard = new AdminVerificationGuard(verify,logger);
    const module = await Test.createTestingModule({
      controllers: [AdminVerificationController],
      providers: [{ provide: AdminVerificationGuard, useValue: guard }, { provide: VerifyAdminUseCase, useValue: verify }],
    }).compile();
    app = module.createNestApplication({ bodyParser: false, logger: false });
    const origins = { admin:[origin], user:["http://127.0.0.1:23109"], target:origin };
    installHttpBoundary(app, { manager, ownerGuard:guard, timeoutMs:5000, logger,
      routes:[adminVerificationRoute(65536)], origins });
    await app.listen(0,"127.0.0.1");
    // 임시 포트가 확정된 다음에만 동일 출처 GET 표본을 허용한다.
    origins.target = await app.getUrl();
    origins.admin.push(origins.target);
    // 기능 : 시험 전용 난수 키로 서명해 검증기와 독립적으로 입력을 구성한다.
    function token(n = 8, fields: Record<string,unknown> = {}, alg = "HS256", wrongKey = false) {
      const now = Math.floor(Date.now()/1000);
      const parts = [{alg},{ sub:account(n), sessionId:id("S",n), loginVersion:2, iat:now-1, exp:now+300,
        iss:issuer, aud:audience, ...fields }].map(v => Buffer.from(JSON.stringify(v)).toString("base64url")).join(".");
      return parts+"."+createHmac("sha256",wrongKey ? randomBytes(32) : key).update(parts).digest("base64url");
    }
    return { db, reader, logs, diagnostics, verify, query, manager, guard, token, origins, base:await app.getUrl(), close };
  } catch (error) {
    try { await close(); } catch (cleanup) { throw new AggregateError([error,cleanup],"Admin setup failed"); }
    throw error;
  }
}
