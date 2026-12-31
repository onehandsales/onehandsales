import { PrismaTransactionManager } from "@/shared/infrastructure/prisma/prisma-transaction-manager";
import type { PrismaService } from "@/shared/infrastructure/prisma/prisma.service";
import { isolatedPostgres } from "../permissions/isolated-postgres";
import { migrate, type Proof, type Confirmation } from "./migration";
import { PrismaBaseline } from "./prisma-baseline";

export const run = "00000000-0000-4000-8000-990000000001";
// 기능 : 수용 표본의 종류와 번호를 합성 UUID로만 변환한다.
export function id(type: string, n: number) {
  return "00000000-0000-4000-8000-" + ("UODSWMA".indexOf(type) + 1) + "0" + String(n).padStart(10, "0");
}

// 기능 : 원행과 별개로 공급자에게 확인했다는 시험용 대응을 만든다.
export function proof(n: number, kind: "full" | "pair" | "empty" | "linked" = "empty"): Proof {
  const full = kind === "full";
  const linked = full || kind === "linked";
  const devices = Array.from({ length: full ? 2 : kind === "pair" ? 1 : 0 }, (_, i) => id("D", 2*n-1+i));
  const sessions = Array.from({ length: full ? 3 : kind === "pair" ? 2 : 0 }, (_, i) => ({
    id: id("S", 3*n-2+i), device: devices[i === 2 ? 1 : 0]!,
  }));
  return { devices, sessions, account: id("U", n), current: true, comparisonKey: true, oldRequestsClosed: true,
    links: linked ? [{ id: id("O", n), provider: "GOOGLE", stored: "stored" + n,
      issuer: "fixture", tenant: "none", subject: "p" + n }] : [] };
}

// 기능 : 한 계정의 모의 상태를 DB 현재 시각에서 상대적으로 준비한다.
export async function seed(db: PrismaService, n = 1, kind: "full" | "pair" | "empty" | "linked" = "full") {
  const user = id("U", n);
  const start = 3 * n - 2;
  await db.$executeRaw`INSERT INTO public."User"(id,email,"createdAt","updatedAt")
    VALUES (${user}::uuid,'fixture@example.invalid',now()-interval '100 seconds',now()-interval '100 seconds')`;
  if (kind === "empty") return;
  if (kind !== "pair") {
    await db.$executeRaw`INSERT INTO public."UserOAuthAccount"(id,"userId",provider,"providerUserId","providerEmail","createdAt","updatedAt")
      VALUES (${id("O", n)}::uuid,${user}::uuid,'GOOGLE',${"stored" + n},${n === 1 ? "Fixture@example.invalid" : "fixture@example.invalid"},
        now()-interval '100 seconds',now()-interval '100 seconds')`;
  }
  if (kind === "linked") return;
  const first = id("D", 2 * n - 1);
  const second = id("D", 2 * n);
  await db.$executeRaw`INSERT INTO public."AuthDevice"(id,"userId","deviceSlot","deviceIdHash","createdAt","updatedAt")
    SELECT k,${user}::uuid,slot::public."AuthDeviceSlot",encode(sha256(uuid_send(k)),'hex'),
       now()-interval '100 seconds',now()-interval '100 seconds'
    FROM (VALUES (${first}::uuid,'MOBILE'),(${second}::uuid,'WORK_LAPTOP')) v(k,slot)
    WHERE slot='MOBILE' OR ${kind === "full"}`;
  await db.$executeRaw`INSERT INTO public."AuthSession"(id,"userId","authDeviceId",status,"refreshTokenHash","expiresAt","revokedAt","createdAt","updatedAt")
    SELECT k,${user}::uuid,device,state::public."AuthSessionStatus",CASE WHEN state='ACTIVE' THEN encode(sha256(uuid_send(k)),'hex') END,
       now()+CASE WHEN state='EXPIRED' THEN interval '-2 seconds' ELSE interval '60 seconds' END,
       CASE WHEN state='REVOKED' THEN now()-interval '1 second' END,now()-interval '100 seconds',
       now()-CASE state WHEN 'ACTIVE' THEN interval '100 seconds' WHEN 'EXPIRED' THEN interval '2 seconds' ELSE interval '1 second' END
    FROM (VALUES (${id("S", start)}::uuid,${first}::uuid,'ACTIVE'),(${id("S", start + 1)}::uuid,${first}::uuid,'REVOKED'),
       (${id("S", start + 2)}::uuid,${second}::uuid,'EXPIRED')) v(k,device,state)
    WHERE state<>'EXPIRED' OR ${kind === "full"}`;
}

// 기능 : 격리 연결과 단일 실행 주체를 조립한다. 대사 증명 없이는 진입하지 않는다.
export async function open() {
  if (!process.env.B05_CLIENTS) throw Error("Use test:db-credentials");
  const cluster = await isolatedPostgres("credentials");
  const { caller, ...tools } = cluster.credentials();
  const manager = new PrismaTransactionManager(caller);
  const runner = new PrismaBaseline(caller);
  // 기능 : 각 시험의 독립 판정으로 한 번만 이행을 시도한다.
  function apply(n: number, overrides: Partial<Confirmation> = {}, timeout = 5000) {
    const target = { run, account: id("U", n) };
    return migrate(target, { ...target, outcome: "original", matches: true, previousClosed: true, ...overrides },
      manager, runner, timeout);
  }
  return { ...cluster, ...tools, caller, apply };
}

export type Fixture = Awaited<ReturnType<typeof open>>;

// 기능 : 다른 제약 실패가 목표 거절로 통과하지 않도록 PostgreSQL 상태까지 확인한다.
export async function rejects(pending: Promise<unknown>, state: string) {
  await expect(pending).rejects.toMatchObject({ meta: { code: state } });
}
