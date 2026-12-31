import type { ProtectedReadScope, TransactionContext } from "@/shared/application/ports/transaction-manager.port";

import type { AdminIdentity } from "@/modules/user/application/ports/user-query.port";

// 역할 : 발급자가 서명하고 서버가 검증한 한 사용자의 조회 조건입니다. 시각 단위는 UTC 밀리초입니다.
export interface VerifiedSession {
  readonly userId: string;
  readonly sessionId: string;
  readonly generation: number;
  readonly issued: number;
  readonly expires: number;
}

// 역할 : 거절 행과 최초 권한 검사에서는 본인 식별값과 표시 자료를 전달하지 않습니다.
export interface AdminObservation {
  readonly at: number;
  readonly sessionExpiry: number;
  readonly active: boolean;
  readonly admin: boolean;
  readonly identity: AdminIdentity | null;
}

// 역할 : Auth의 유효 세션과 User의 제한된 본인 투영을 같은 시점에 대조하는 공개 읽기 포트입니다.
export interface AdminIdentityQuery {
  // 기능 : 전달받은 보호 문맥의 한 문장으로 귀속·상태를 확인합니다.
  observe(context: TransactionContext, scope: ProtectedReadScope, session: VerifiedSession,
    includeIdentity: boolean): Promise<AdminObservation | null>;
}
