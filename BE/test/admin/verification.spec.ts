import { requireAdmin, verifyDelivery } from "@/modules/auth/application/use-cases/verify-admin.use-case";
import { JoseAdminTokenVerifier } from "@/modules/auth/infrastructure/security/jose-admin-token-verifier.adapter";
import { randomBytes } from "node:crypto";
import { Test } from "@nestjs/testing";
import { adminVerificationRoute } from "@/modules/auth/presentation/http/admin-verification.controller";
import { installHttpBoundary } from "@/shared/presentation/http/http-boundary";

const jwt = { userId:"u", sessionId:"s", generation:2, issued:1000, expires:3000 };
const admin = { at:1500, sessionExpiry:2500, active:true, admin:true, identity:null };

test("A4 격리 한도나 허용한 출처 검사 순서가 달라지면 등록 전에 중단한다", async () => {
  const module = await Test.createTestingModule({}).compile();
  const app = module.createNestApplication({ bodyParser: false, logger: false });
  try {
    // 1. 미등록 앱에서 설정 검사만 실행한다. 조회나 실제 전송은 허용하지 않는다.
    const options = {
      ownerGuard: { canActivate: () => false },
      manager: { startBudget: jest.fn() },
      logger: { log: jest.fn(), warn: jest.fn(), error: jest.fn() },
      origins: { user: [], admin: ["http://127.0.0.1:23108"], target: "http://127.0.0.1:23108" },
    };
    const route = adminVerificationRoute(65536);
    // 2. 각 거절 후에도 원래 설정으로는 정확히 한 번 등록할 수 있어야 한다.
    for (const timeoutMs of [4999, 5001]) {
      expect(() => installHttpBoundary(app, { ...options, routes: [route], timeoutMs })).toThrow("configuration");
    }
    for (const invalid of [{responseBytes: 65535}, {responseBytes: 65537}, {beforeOrigin: () => true},
      {originError: "InvalidRefreshOrigin" as const}, {expose: ["x-submission-read"] as const}]) {
      expect(() => installHttpBoundary(app, { ...options, routes: [{ ...route, ...invalid }], timeoutMs: 5000 }))
        .toThrow("configuration");
    }
    installHttpBoundary(app, { ...options, routes: [route], timeoutMs: 5000 });
    expect(options.manager.startBudget).not.toHaveBeenCalled();
  } finally {
    await app.close();
  }
});

test("A2 설정 누락·짧은 키를 로컬 기본값으로 보충하지 않는다", () => {
  expect(() => new JoseAdminTokenVerifier(randomBytes(32)," ","target")).toThrow("settings");
  expect(() => new JoseAdminTokenVerifier(randomBytes(8),"issuer","target")).toThrow("settings");
});

test("A2 UTC 경계와 유효 세션의 비활성·역할 상실 순서를 구분한다",() => {
  expect(requireAdmin(jwt,{...admin,at:2499})).toMatchObject({admin:true});
  expect(() => requireAdmin(jwt,{...admin,at:2500})).toThrow("SESSION_EXPIRED");
  expect(() => requireAdmin(jwt,{...admin,at:3000})).toThrow("AUTH_REQUIRED");
  expect(() => requireAdmin(jwt,{...admin,active:false,admin:false})).toThrow("InactiveUser");
  expect(() => requireAdmin(jwt,{...admin,admin:false})).toThrow("ADMIN_FORBIDDEN");
  expect(() => requireAdmin(jwt,null)).toThrow("AUTH_REQUIRED");
});

test("A3 송신 직전의 두 만료와 시간 근거 소실을 구분한다",() => {
  expect(() => verifyDelivery(jwt,admin,999,2499)).not.toThrow();
  expect(() => verifyDelivery(jwt,admin,1000,2500)).toThrow("SESSION_EXPIRED");
  expect(() => verifyDelivery(jwt,admin,1500,3000)).toThrow("AUTH_REQUIRED");
  expect(() => verifyDelivery(jwt,{...admin,sessionExpiry:4000},1500,3000)).toThrow("AUTH_REQUIRED");
  expect(() => verifyDelivery(jwt,admin,1000,2499)).toThrow("READ_FAILED");
  expect(() => verifyDelivery(jwt,{...admin,at:NaN},1,1501)).toThrow("READ_FAILED");
});

test("A2·3 관찰 시각이 불명인 결과는 잘못된 자격으로 판정하지 않는다", () => {
  for (const row of [{...admin, at:NaN}, {...admin,sessionExpiry:Infinity}]) {
    expect(() => requireAdmin(jwt,row)).toThrow("READ_FAILED");
    expect(() => verifyDelivery(jwt,row,1,3000)).toThrow("READ_FAILED");
  }
  for (const delta of [-1,0,1]) {
    const row = { ...admin, at:3000+delta, sessionExpiry:4000 };
    if (delta < 0) expect(requireAdmin(jwt,row)).toBe(row);
    else expect(() => requireAdmin(jwt,row)).toThrow("AUTH_REQUIRED");
    if (delta >= 0) expect(() => requireAdmin(jwt,{...admin,at:2500+delta})).toThrow("SESSION_EXPIRED");
  }
});
