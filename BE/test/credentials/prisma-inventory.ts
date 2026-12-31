import type { PrismaService } from "@/shared/infrastructure/prisma/prisma.service";
import { classify, type Origin, type Proof } from "./migration";

// 기능 : 동결된 DB의 각 원행을 정확히 한 번 분류하고, 이행자가 바꿀 수 없는 명세로 저장한다.
export async function capture(db: PrismaService, run: string, proofs: Proof[], singleActive = false) {
  return db.$transaction(async tx => {
    // 1. 구 쓰기·사건 누락·키 충돌 양쪽을 확인한다. 비교용 내부 키를 진단이나 명세에 내보내지 않는다.
    await tx.$executeRaw`SET LOCAL TIME ZONE 'UTC'`;
    await tx.$executeRaw`SET LOCAL search_path=pg_catalog,protected_internal,pg_temp`;
    await tx.$executeRaw`LOCK TABLE public."User",public."UserOAuthAccount",public."AuthDevice",
      public."AuthSession",public."AuthSessionEvent" IN SHARE MODE NOWAIT`;
    // 알려지지 않은 파생 DML을 동결 시점의 정상 목록으로 채택하지 않는다.
    const [inventory] = await tx.$queryRaw<{ valid: boolean }[]>`
      WITH listed AS (
        SELECT t.tgname AS name,t.tgenabled AS enabled,c.relname AS rel,p.proname AS proc,p.pronamespace AS ns
        FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_proc p ON p.oid=t.tgfoid
        WHERE NOT t.tgisinternal AND c.relnamespace='public'::regnamespace
          AND c.relname IN ('User','UserOAuthAccount','AuthDevice','AuthSession','AuthSessionEvent'))
      SELECT EXISTS (SELECT FROM protected_data.b05_install JOIN protected_data.b05_triggers USING(items)
        JOIN protected_data.b05_boundary USING(digest)) AND count(*) FILTER (WHERE proc<>'inject')=9 AND bool_and(enabled='O'
        AND ns='protected_internal'::regnamespace AND
        ((name='b05_guard' AND proc='b05_guard' AND rel<>'AuthSessionEvent')
        OR (name='b05_event' AND proc='b05_event_guard' AND rel='AuthSessionEvent')
        OR (name='b05_parent' AND proc='b05_parent_closed' AND rel IN ('User','AuthDevice'))
        OR (name='b05_pair' AND proc='b05_pair' AND rel IN ('AuthSession','AuthSessionEvent'))
        OR (proc='inject' AND name IN ('a_before','wait_after') AND to_regclass('protected_data.b05_injection') IS NOT NULL)))
        AS valid FROM listed`;
    if (!inventory?.valid) throw Error("Unexpected credential trigger");
    const rows = await tx.$queryRaw<Origin[]>`
      WITH devices AS (SELECT *,count(*) FILTER(WHERE status='ACTIVE') OVER (PARTITION BY "userId","deviceSlot") AS slots
        FROM public."AuthDevice"),
      sessions AS (SELECT *,count(*) OVER (PARTITION BY "refreshTokenHash") AS copies,
        count(*) FILTER(WHERE status='ACTIVE') OVER (PARTITION BY "authDeviceId") AS busy FROM public."AuthSession")
      SELECT p.account,p.rel,p.id,p.parent,o.provider::text,o."providerUserId" AS stored,
        CASE WHEN s."userId"<>d."userId" THEN d."userId" END AS "otherOwner",
        coalesce((s."refreshTokenHash" IS NOT NULL AND s.copies>1)
          OR (${singleActive} AND (s.busy>1 OR d.slots>1)),false) AS collision,
        (p.revision IS NULL AND p.generation IS NULL AND u.id IS NOT NULL AND
          (u.status='DELETED')=(u."deletedAt" IS NOT NULL) AND
          CASE p.rel WHEN 'UserOAuthAccount' THEN o."providerUserId" ~ '[^[:space:]]'
            WHEN 'AuthDevice' THEN d."deviceIdHash" ~ '^[0-9a-f]{64}$'
              AND (d.status='REVOKED')=(d."revokedAt" IS NOT NULL)
              AND (d.status='REPLACED')=(d."replacedAt" IS NOT NULL)
              AND coalesce(d."revokedAt",d."replacedAt",d."createdAt")>=d."createdAt"
            WHEN 'AuthSession' THEN d.id IS NOT NULL AND s."expiresAt">s."createdAt"
              AND (s.status='REVOKED')=(s."revokedAt" IS NOT NULL) AND coalesce(s."revokedAt",s."createdAt")>=s."createdAt"
              AND NOT EXISTS (SELECT FROM public."AuthSessionEvent" e WHERE e."sessionId"=s.id)
              AND CASE WHEN s.status='ACTIVE' THEN u.status='ACTIVE' AND d.status='ACTIVE'
                AND s."expiresAt">clock_timestamp() AND s."refreshTokenHash" ~ '^[0-9a-f]{64}$'
                ELSE s."refreshTokenHash" IS NULL AND
                  (s.status<>'EXPIRED' OR s."expiresAt"<=clock_timestamp()) END
            ELSE true END) IS TRUE AS valid
        FROM protected_data.b05_source p LEFT JOIN public."User" u ON u.id=p.account
        LEFT JOIN public."UserOAuthAccount" o ON p.rel='UserOAuthAccount' AND o.id=p.id
        LEFT JOIN sessions s ON p.rel='AuthSession' AND s.id=p.id
        LEFT JOIN devices d ON d.id=CASE WHEN p.rel='AuthDevice' THEN p.id ELSE s."authDeviceId" END`;
    const decisions = classify(rows, proofs);
    const data = JSON.stringify(Array.from(decisions, ([account, value]) => ({ account, ...value })));
    // 2. 단일 동결 지점과 전체 원행의 대응을 양방향 검산한다.
    const total = await tx.$executeRaw`INSERT INTO protected_data.b05_plan
      SELECT p.account,p.rel,p.id,p.parent,p.fingerprint,p.original,p.state,d.decision,d.reason
      FROM protected_data.b05_source p JOIN jsonb_to_recordset(${data}::jsonb)
        AS d(account uuid,decision text,reason text) USING(account)`;
    const [diff] = await tx.$queryRaw<{ mismatch: boolean }[]>`
      SELECT EXISTS(SELECT FROM protected_data.b05_source s FULL JOIN protected_data.b05_plan p
        USING(account,rel,id,parent,fingerprint,original,state) WHERE s.id IS NULL OR p.id IS NULL) AS mismatch`;
    if (total !== rows.length || diff?.mismatch !== false) throw Error("Incomplete classification");
    await tx.$executeRaw`INSERT INTO protected_data.b05_gate(run,frozen,deadline,rules,triggers)
      SELECT ${run}::uuid,true,clock_timestamp()+interval '10 minutes',1,items FROM protected_data.b05_triggers`;
    // 3. 별도 대사자에게 동결 당시 계정별 비교값만 돌려준다. 이후 재조회에서 새 명세로 교체하지 않는다.
    const witnesses = await tx.$queryRaw<{ account: string; digest: string }[]>`
      SELECT account,protected_internal.b05_reference(account) AS digest
      FROM protected_data.b05_plan GROUP BY account`;
    return { decisions, reference: new Map(witnesses.map(w => [w.account,w.digest])) };
  }, { isolationLevel: "ReadCommitted" });
}
