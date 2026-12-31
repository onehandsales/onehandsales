import type { ProtectedTransactionManager, RequestTimeBudget } from "@/shared/application/ports/transaction-manager.port";
import type { AdminIdentityQuery, AdminObservation, VerifiedSession } from "../ports/admin-identity-query.port";

// 역할 : 자격 원문은 검증 시에만 사용하고 이후에는 검증된 요청 전용 조건만 보유합니다.
export interface AdminTokenVerifier {
  // 기능 : 허용한 내부 발급자의 서명과 필수 항목을 확인합니다.
  verify(token: string): Promise<VerifiedSession>;
}

// 역할 : 서버가 구분 가능한 거절 사유만 화면 경계로 보냅니다.
export class AdminVerificationError extends Error {
  // 기능 : 원인 예외와 개인정보는 응답이나 진단에 포함하지 않습니다.
  constructor(readonly reason: "AUTH_REQUIRED" | "SESSION_EXPIRED" | "InactiveUser" | "ADMIN_FORBIDDEN" | "READ_FAILED") {
    super(reason);
  }
}

// 역할 : 최초 검사와 최종 조회가 공유하는 한 요청의 표지와 시간 한도입니다.
export interface AdminAttempt {
  readonly session: VerifiedSession;
  readonly subject: symbol;
  readonly budget: RequestTimeBudget;
  readonly signal: AbortSignal;
}

// 기능 : 세션 귀속·기한·계정·역할 순으로 판정하고 소속과 메일은 사용하지 않습니다.
export function requireAdmin(session: VerifiedSession, row: AdminObservation | null) {
  // 1. 귀속이 확인된 세션에서만 두 만료를 구별한다.
  if (!row) throw new AdminVerificationError("AUTH_REQUIRED");
  if (!Number.isFinite(row.at) || !Number.isFinite(row.sessionExpiry)) throw new AdminVerificationError("READ_FAILED");
  if (session.issued > row.at || session.expires <= row.at) throw new AdminVerificationError("AUTH_REQUIRED");
  if (row.sessionExpiry <= row.at) throw new AdminVerificationError("SESSION_EXPIRED");
  // 2. 계정이 유효한 경우에만 플랫폼 역할을 판정한다.
  if (!row.active) throw new AdminVerificationError("InactiveUser");
  if (!row.admin) throw new AdminVerificationError("ADMIN_FORBIDDEN");
  return row;
}

// 기능 : 직렬화가 끝난 순간 두 만료와 DB 잔여를 대조한다. 시계 차이로 시간을 늘리지 않는다.
export function verifyDelivery(session: VerifiedSession, row: AdminObservation, elapsed: number, now: number) {
  // 1. 판정 시각이 불완전하면 실제 만료를 추측하지 않는다.
  if (![elapsed, now, session.issued, session.expires, row.sessionExpiry, row.at].every(Number.isFinite) ||
    elapsed < 0 || now < session.issued) throw new AdminVerificationError("READ_FAILED");
  // 2. 확인한 UTC 만료를 우선하고 단조 경과로 만료 시간을 연장하지 않는다.
  if (now >= session.expires) throw new AdminVerificationError("AUTH_REQUIRED");
  if (now >= row.sessionExpiry) throw new AdminVerificationError("SESSION_EXPIRED");
  if (elapsed >= Math.min(session.expires, row.sessionExpiry) - row.at) {
    throw new AdminVerificationError("READ_FAILED");
  }
}

// 역할 : 관리자 확인의 두 독립 읽기와 송신 직전 판정을 소유합니다.
export class VerifyAdminUseCase {
  // 기능 : 인증과 표시 투영은 공개 포트로만 요청합니다.
  constructor(private readonly tokens: AdminTokenVerifier, private readonly identities: AdminIdentityQuery,
    private readonly manager: ProtectedTransactionManager) {}

  // 기능 : 서명 검증 후 Guard에서 한 번만 현재 권한을 확인합니다.
  async authenticate(token: string, budget: RequestTimeBudget, signal: AbortSignal): Promise<AdminAttempt> {
    // 1. 서명 검증이 끝난 조건만 최초 읽기의 주체에 묶는다.
    const session = await this.tokens.verify(token);
    const attempt = { session, subject: Symbol("admin"), budget, signal };
    // 2. 표시값은 요청하지 않고 현재 관리자 여부만 검사한다.
    await this.observe(attempt, false);
    return attempt;
  }

  // 기능 : Guard의 관찰값을 캐시하지 않고 새 읽기로 응답의 현재 권한과 기한을 검증합니다.
  async current(attempt: AdminAttempt) {
    // 1. 최종 관찰에서 귀속과 표시 필드가 함께 확인되어야 한다.
    const { row, start } = await this.observe(attempt, true);
    const identity = row.identity;
    if (!identity || Object.keys(identity).length !== 9 ||
        identity.id !== attempt.session.userId || identity.platformRole !== "ADMIN" ||
        ![identity.email,identity.name,identity.externalAuthUserId].every(v => v === null || typeof v === "string") ||
        ![identity.timeZone, identity.preferredLocale, identity.countryCode, identity.defaultCurrencyCode]
          .every(value => typeof value === "string" && value.trim())) throw new Error("Invalid admin projection");
    // 2. 직렬화 뒤에도 같은 주체의 만료를 검사할 수 있도록 판정을 인계한다.
    return {
      identity,
      // 기능 : 응답에 기한을 싣지 않고 같은 시도의 송신에만 사용합니다.
      beforeSend: () => verifyDelivery(attempt.session, row, performance.now() - start, Date.now()),
    };
  }

  // 기능 : 각 판정은 같은 예산과 주체로 별개의 READ COMMITTED 한 문장을 소유합니다.
  private async observe(attempt: AdminAttempt, includeIdentity: boolean) {
    const { session, subject, budget, signal } = attempt;
    const scope = { phase: "recheck", subject, purpose: "auth.admin.me.verify" } as const;
    let start = 0;
    let observation: AdminObservation | null;
    try {
      // 1. 풀 대기와 SQL 대기 전후 모두 현재 요청의 잔여 시간을 사용한다.
      signal.throwIfAborted();
      observation = await this.manager.runProtectedRead(scope, budget, context => {
        signal.throwIfAborted();
        start = performance.now();
        return this.identities.observe(context, scope, session, includeIdentity);
      });
      signal.throwIfAborted();
      budget.remainingMs();
    } catch {
      throw new AdminVerificationError("READ_FAILED");
    }
    // 2. 조회 실패와 유효하지 않은 자격을 구별한다.
    return { row: requireAdmin(session, observation), start };
  }
}
