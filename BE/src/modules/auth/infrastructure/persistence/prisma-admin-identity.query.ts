import { Prisma } from "@prisma/client";
import type { ProtectedReadScope, TransactionContext } from "@/shared/application/ports/transaction-manager.port";
import { queryProtectedRead } from "@/shared/infrastructure/prisma/prisma-protected-read";
import type { AdminIdentityQuery, AdminObservation, VerifiedSession } from "../../application/ports/admin-identity-query.port";

// 역할 : User 공개 본인 투영과 Auth 원본을 하나의 보호 읽기로 결합합니다.
export class PrismaAdminIdentityQuery implements AdminIdentityQuery {
  // 기능 : 세션과 기기가 모두 같은 사람에게 귀속될 때만 계정 상태와 제한된 표시값을 제공합니다.
  async observe(context: TransactionContext, scope: ProtectedReadScope, session: VerifiedSession,
    includeIdentity: boolean) {
    // 1. 격리 최종 구조의 양수 세대만 사용한다. 교체·회수·귀속 불일치는 행을 내보내지 않는다.
    const rows = await queryProtectedRead<AdminObservation[]>(context, scope, Prisma.sql`
      WITH instant AS MATERIALIZED (SELECT clock_timestamp() AS t)
      SELECT floor(extract(epoch FROM t)*1000)::float8 AS at,
        (extract(epoch FROM s."expiresAt")*1000)::float8 AS "sessionExpiry",
        (u.status='ACTIVE' AND u."deletedAt" IS NULL) AS active, u."platformRole"='ADMIN' AS admin,
        CASE WHEN ${includeIdentity} AND u.status='ACTIVE' AND u."deletedAt" IS NULL AND u."platformRole"='ADMIN'
          AND t < s."expiresAt" AND extract(epoch FROM t)*1000 >= ${session.issued}::bigint
          AND extract(epoch FROM t)*1000 < ${session.expires}::bigint
        THEN jsonb_build_object('id',u.id,'platformRole',u."platformRole",'name',u."displayName",'email',u.email,
          'externalAuthUserId',(SELECT o."providerUserId" FROM public."UserOAuthAccount" o
            WHERE o."userId"=u.id ORDER BY o."createdAt",o.id LIMIT 1),
          'timeZone',u."timeZone",'preferredLocale',u."preferredLocale",'countryCode',u."countryCode",
          'defaultCurrencyCode',u."defaultCurrencyCode") END AS identity
      FROM public."AuthSession" s JOIN public."AuthDevice" d ON d.id=s."authDeviceId" AND d."userId"=s."userId"
        JOIN public."User" u ON u.id=s."userId" CROSS JOIN instant
      WHERE s.id=${session.sessionId}::uuid AND s."userId"=${session.userId}::uuid
        AND s."loginVersion"=${session.generation}::int AND s."loginVersion">0
        AND s.status='ACTIVE' AND s."revokedAt" IS NULL AND d.status='ACTIVE'
        AND d."revokedAt" IS NULL AND d."replacedAt" IS NULL`);
    // 2. PK 조회의 모호한 결과를 임의로 첫 행에 귀속하지 않는다.
    if (rows.length > 1) throw new Error("Ambiguous admin observation");
    return rows[0] ?? null;
  }
}
