import type { PrismaService } from "@/shared/infrastructure/prisma/prisma.service";
import { id, rejects, type Fixture } from "./fixture";
import { intact, type History } from "./integrity";

// 기능 : 별도 합성 사본에서만 새 세션과 사건의 물리 불변식을 검증한다. 자격은 발급하지 않는다.
export async function issue(db: PrismaService, n: number, device: number, owner = 1, digest = n, expired = false) {
  // 1. 새 합성 원본과 발급 사건을 한 번에 저장한다.
  await db.$transaction(async tx => {
    await tx.$executeRaw`INSERT INTO public."AuthSession"(id,"userId","authDeviceId","loginVersion","refreshTokenHash","expiresAt","updatedAt")
      VALUES (${id("S", n)}::uuid,${id("U", owner)}::uuid,${id("D", device)}::uuid,1, lpad(${String(digest)},64,'0'),
        clock_timestamp()+CASE WHEN ${expired} THEN interval '250 ms' ELSE interval '60 seconds' END,clock_timestamp())`;
    await tx.$executeRaw`INSERT INTO public."AuthSessionEvent"
      SELECT id,0,1,'ISSUE',status,"updatedAt" FROM public."AuthSession" WHERE id=${id("S", n)}::uuid`;
  });
}

// 기능 : 명시한 이전 판·세대·현재 비교값과 일치한 합성 원본에만 한 판을 추가한다.
async function step(db: PrismaService, n: number, generation: number, old: number,
  kind: "LOGIN" | "ROTATE" | "REVOKE" | "EXPIRE", next?: number) {
  const state = kind === "REVOKE" ? "REVOKED" : kind === "EXPIRE" ? "EXPIRED" : "ACTIVE";
  // 1. 종료·만료·옛 세대의 시도와 유효한 전이를 나눈다.
  return db.$transaction(async tx => {
    const changed = await tx.$executeRaw`UPDATE public."AuthSession" SET status=${state}::public."AuthSessionStatus",
      "updatedAt"=clock_timestamp(), "eventRevision"="eventRevision"+1,"loginVersion"="loginVersion"+${Number(kind === "LOGIN")}::int,
      "refreshTokenHash"=${next ? String(next).padStart(64, "0") : null},
      "revokedAt"=CASE WHEN ${state}='REVOKED' THEN clock_timestamp() END
      WHERE id=${id("S", n)}::uuid AND "loginVersion"=${generation} AND status='ACTIVE'
        AND ("expiresAt"<=clock_timestamp())=${kind === "EXPIRE"}
        AND "refreshTokenHash"=lpad(${String(old)},64,'0')`;
    if (changed) {
      await tx.$executeRaw`INSERT INTO public."AuthSessionEvent"
        SELECT id,"eventRevision","loginVersion",${kind}::public."AuthSessionEventKind",status,"updatedAt"
        FROM public."AuthSession" WHERE id=${id("S", n)}::uuid`;
    }
    return changed;
  });
}

// 기능 : 두 연결의 모의 회전 승자와 독립적인 이력 대조·유실 판정을 검사한다.
export async function transitions({ admin, locker }: Fixture) {
  // 1. 새 세션 판과 로그인 세대를 분리하고 서로 다른 두 연결에서 동일 이전값을 사용한다.
  // 기능 : 사건 조회 전에 매 전이의 원 세션에서 시각을 따로 보존한다.
  async function observed() {
    const current = await admin.authSession.findUniqueOrThrow({ where: { id: id("S",4) }, select: { updatedAt: true } });
    return current.updatedAt;
  }
  await issue(admin, 4, 4);
  const stamps = [await observed()];
  await rejects(step(admin,4,1,4,"ROTATE",4), "P7508");
  await rejects(admin.$executeRaw`UPDATE public."AuthSession" SET "eventRevision"=1,
    "refreshTokenHash"=repeat('c',64) WHERE id=${id("S",4)}::uuid`, "P7504");
  await rejects(admin.$transaction(async tx => {
    await tx.$executeRaw`UPDATE public."AuthSession" SET "eventRevision"=1,
      "refreshTokenHash"=repeat('c',64) WHERE id=${id("S",4)}::uuid`;
    await tx.$executeRaw`INSERT INTO public."AuthSessionEvent"
      SELECT id,1,1,'ROTATE',status,"updatedAt" FROM public."AuthSession" WHERE id=${id("S",4)}::uuid`;
    await tx.$executeRaw`SET CONSTRAINTS ALL IMMEDIATE`;
    await tx.$executeRaw`SET CONSTRAINTS ALL DEFERRED`;
    await tx.$executeRaw`UPDATE public."AuthSession" SET "eventRevision"=2,
      "refreshTokenHash"=repeat('d',64) WHERE id=${id("S",4)}::uuid`;
  }), "P7508");
  for (const kind of ["LOGIN","ROTATE"]) {
    await rejects(admin.$transaction(async tx => {
      await tx.$executeRaw`UPDATE public."AuthSession" SET "eventRevision"=1,
        "loginVersion"=${kind==="LOGIN" ? 1 : 2}::int,"refreshTokenHash"=repeat('c',64)
        WHERE id=${id("S",4)}::uuid`;
      await tx.$executeRaw`INSERT INTO public."AuthSessionEvent"
        SELECT id,1,"loginVersion",${kind}::public."AuthSessionEventKind",status,"updatedAt"
        FROM public."AuthSession" WHERE id=${id("S",4)}::uuid`;
    }), "P7503");
  }
  await admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=1 WHERE id=${id("D",4)}::uuid`;
  const winners = await Promise.all([step(admin, 4, 1, 4, "ROTATE", 14), step(locker, 4, 1, 4, "ROTATE", 24)]);
  expect([...winners].sort()).toEqual([0, 1]);
  stamps.push(await observed());
  expect(await step(admin, 4, 1, winners[0] ? 14 : 24, "LOGIN", 34)).toBe(1);
  stamps.push(await observed());
  await admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=2 WHERE id=${id("D",4)}::uuid`;
  expect(await step(admin, 4, 1, 34, "ROTATE", 44)).toBe(0);
  expect(await step(admin, 4, 1, 34, "REVOKE")).toBe(0);
  expect(await step(admin, 4, 2, 34, "REVOKE")).toBe(1);
  stamps.push(await observed());
  await admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=3 WHERE id=${id("D",4)}::uuid`;
  const rows = await admin.$queryRaw<History[]>`SELECT "sessionId" AS sid,"eventRevision" AS revision,"loginVersion" AS generation,
    kind::text,"resultStatus"::text AS state,"occurredAt" AS occurred FROM public."AuthSessionEvent"
    WHERE "sessionId"=${id("S",4)}::uuid ORDER BY "eventRevision"`;
  expect(rows.map(r => [r.kind,r.generation,r.revision])).toEqual([
    ["ISSUE",1,0n],["ROTATE",1,1n],["LOGIN",2,2n],["REVOKE",2,3n],
  ]);
  const [parent] = await admin.$queryRaw<History[]>`SELECT id AS sid,"loginVersion" AS generation,"eventRevision" AS revision,
    status::text AS state FROM public."AuthSession" WHERE id=${id("S",4)}::uuid AND "refreshTokenHash" IS NULL`;
  const expected: History[] = ["ISSUE","ROTATE","LOGIN","REVOKE"].map((kind,i) => ({
    kind, sid: id("S",4), revision: BigInt(i), generation: i<2 ? 1 : 2,
    state: i===3 ? "REVOKED" : "ACTIVE", occurred: stamps[i]!,
  }));
  expect(intact(expected, rows, parent)).toBe(true);
  expect(intact(expected, rows.map((r,i) => i===2 ? { ...r, generation: 1 } : r), parent)).toBe(false);
  expect(intact(expected, rows.map((r,i) => i===1 ? { ...r, occurred: new Date(0) } : r), parent)).toBe(false);
  expect(intact(expected, rows, { ...parent!,state:"ACTIVE" })).toBe(false);
  for (const lost of [0,1,3]) {
    expect(intact(expected, rows.filter((_, i) => i !== lost), parent)).toBe(false);
    await rejects(admin.$executeRaw`DELETE FROM public."AuthSessionEvent" WHERE "eventRevision"=${lost}`, "P7501");
  }
  expect(intact(expected, rows)).toBe(false);
  expect(intact(expected, rows.map((r,i) => i===1 ? { ...r, sid: id("S",5) } : r), parent)).toBe(false);
  await rejects(admin.$executeRaw`UPDATE public."AuthSession" SET "eventRevision"="eventRevision"+1
    WHERE id=${id("S",4)}::uuid`, "P7508");
  await rejects(admin.$executeRaw`UPDATE public."AuthSessionEvent" SET kind='ISSUE'`, "P7501");
  expect(await admin.transitionEvidence.count()).toBe(0);
  await rejects(admin.$executeRaw`UPDATE public."AuthDevice" SET "deviceIdHash"=repeat('b',64)
    WHERE id=${id("D",4)}::uuid`, "P7510");
  // 정지와 해제 순번은 실제 업무 대신 격리 사본의 독립 입력으로 공급한다.
  await issue(admin, 1, 1);
  await issue(admin, 2, 2);
  await admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=CASE id WHEN ${id("D",1)}::uuid THEN 39 ELSE 40 END
    WHERE id IN (${id("D",1)}::uuid,${id("D",2)}::uuid)`;
  // 2. 정지선과 양쪽 회수는 모의하더라도 한 확정 단위여야 한다.
  await admin.$transaction(async tx => {
    await tx.$executeRaw`UPDATE public."User" SET "authCutoffOrder"=42,status='SUSPENDED' WHERE id=${id("U",1)}::uuid`;
    expect(await tx.$executeRaw`UPDATE public."AuthSession" SET status='REVOKED',"eventRevision"=1,
      "refreshTokenHash"=NULL,"revokedAt"=clock_timestamp(),"updatedAt"=clock_timestamp()
      WHERE "userId"=${id("U",1)}::uuid AND status='ACTIVE' AND "loginVersion"=1`).toBe(2);
    expect(await tx.$executeRaw`INSERT INTO public."AuthSessionEvent"
      SELECT id,1,1,'REVOKE',status,"updatedAt" FROM public."AuthSession"
      WHERE "userId"=${id("U",1)}::uuid AND "eventRevision"=1 AND status='REVOKED'`).toBe(2);
  });
  await rejects(issue(admin, 7, 1), "P7518");
  await admin.$executeRaw`UPDATE public."User" SET "authCutoffOrder"=44,status='ACTIVE' WHERE id=${id("U",1)}::uuid`;
  expect(await admin.$queryRaw`SELECT count(*)::int AS events,count(*) FILTER (WHERE e.kind='REVOKE' AND
    s."loginVersion"=1 AND s."eventRevision"=1 AND s."refreshTokenHash" IS NULL)::int AS ended
    FROM public."AuthSession" s JOIN public."AuthSessionEvent" e ON s.id=e."sessionId" WHERE s.id IN
    (${id("S",1)}::uuid,${id("S",2)}::uuid)`).toEqual([{ events: 4, ended: 2 }]);
  expect(await admin.$queryRaw`SELECT k FROM public."User" CROSS JOIN (VALUES(41),(43),(45)) q(k)
    WHERE id=${id("U",1)}::uuid AND k>"authCutoffOrder"`).toEqual([{ k: 45 }]);
  await admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=46 WHERE id=${id("D",2)}::uuid`;
  await admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=50,status='REVOKED',"revokedAt"=now() WHERE id=${id("D",1)}::uuid`;
  expect(await admin.$queryRaw`SELECT k FROM (VALUES ('MOBILE',49),('MOBILE',50),('MOBILE',51),('WORK_LAPTOP',48)) q(slot,k)
    JOIN public."User" u ON u.id=${id("U",1)}::uuid WHERE k>greatest(u."authCutoffOrder",
      (SELECT max("lastAuthOrder") FROM public."AuthDevice" WHERE "userId"=u.id AND "deviceSlot"::text=slot)) ORDER BY k`)
    .toEqual([{ k: 48 },{ k: 51 }]);
  await rejects(issue(admin, 7, 1), "P7518");
  await issue(admin, 8, 4, 1, 8, true);
  await admin.$executeRaw`SELECT pg_sleep(greatest(0,extract(epoch FROM "expiresAt"-clock_timestamp()))+0.005)
    FROM public."AuthSession" WHERE id=${id("S",8)}::uuid`;
  expect(await step(admin,8,1,8,"ROTATE",18)).toBe(0);
  await rejects(admin.$executeRaw`INSERT INTO public."AuthSessionEvent" VALUES
    (${id("S",8)}::uuid,1,1,'ROTATE','ACTIVE',clock_timestamp())`, "P7502");
  return step(admin, 8, 1, 8, "EXPIRE");
}
