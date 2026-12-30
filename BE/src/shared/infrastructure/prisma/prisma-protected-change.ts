import { Prisma } from "@prisma/client";
import {
  ChangeCommitUnknown,
  type ProtectedChangeRunner,
  type ProtectedChangeScope,
  type RequestTimeBudget,
  type TransactionContext,
} from "@/shared/application/ports/transaction-manager.port";
import { isActiveStage, withProtectedStage } from "./prisma-transaction-scope";
import type { PrismaService } from "./prisma.service";

type Argument = string | bigint | boolean | number | null;

// 역할 : 소유 모듈의 어댑터가 조립할 때 한 함수와 동기식 인자 변환을 고정합니다.
interface ChangeEntry<Input> {
  readonly purpose: string;
  readonly name: string;
  // 기능 : 대기 전에 명령에서 필요한 바인딩 값만 복사합니다.
  bind(context: TransactionContext, input: Input): readonly Argument[];
}

// 역할 : 실행 전용 풀에서 지정된 변경 함수 한 번과 즉시 확정만 허용합니다.
export class PrismaProtectedChange<Input, Result> implements ProtectedChangeRunner<Input, Result> {
  private readonly entry: ChangeEntry<Input>;

  // 기능 : 업무 입력이 진입 함수나 스키마를 바꾸지 못하도록 어댑터 설정만 받습니다.
  constructor(private readonly prisma: PrismaService, entry: ChangeEntry<Input>) {
    const { purpose, name, bind } = entry;
    if (typeof purpose !== "string" || !purpose.trim() || typeof name !== "string" || !/^[a-z][a-z0-9_]{0,62}$/.test(name)) {
      throw new Error("Invalid change entry");
    }
    this.entry = Object.freeze({ purpose, name, bind });
  }

  // 기능 : 현재 요청에서 승인된 한 변경을 실행하고 commit 응답을 받은 결과만 반환합니다.
  async runChange(scope: ProtectedChangeScope, budget: RequestTimeBudget, input: Input): Promise<Result> {
    // 1. 같은 요청의 읽기·변경 단계에서 주체와 시간 예산을 공유한다.
    const { phase, subject, purpose } = scope;
    if (phase !== "change" || typeof subject !== "symbol" || purpose !== this.entry.purpose) {
      throw new Error("Invalid protected change scope");
    }
    return withProtectedStage({ phase, subject, purpose }, budget, async context => {
      // 2. SQL 조각·객체·지연 평가 인자를 받지 않는다. 식별자는 조립 시 검증한 한 이름뿐이다.
      const args = [...this.entry.bind(context, input)];
      if (args.some(value => value !== null && !["string", "bigint", "boolean", "number"].includes(typeof value))) {
        throw new Error("Invalid change argument");
      }
      const entry = Prisma.raw(`protected_api."${this.entry.name}"`);
      const sql = Prisma.sql`SELECT ${entry}(${args.length ? Prisma.join(args) : Prisma.empty}) AS result`;
      const remaining = budget.remainingMs();
      let readyToCommit = false;
      try {
        return await this.prisma.$transaction(async client => {
          // 3. 획득 대기를 차감하고 실제 로그인·현재 역할·격리 수준을 확인한다.
          const limit = remainingForChange(context, budget);
          const [role] = await client.$queryRaw<{ allowed: boolean }[]>`
            SELECT session_user = 'oh_writer' AND current_user = session_user AND r.rolcanlogin
              AND EXISTS (SELECT 1 FROM pg_catalog.pg_stat_get_activity(pg_catalog.pg_backend_pid()) a
                          WHERE a.usesysid = r.oid)
              AND NOT (rolsuper OR rolinherit OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls)
              AND NOT EXISTS (SELECT 1 FROM pg_catalog.pg_auth_members WHERE member = r.oid)
              AND pg_catalog.current_setting('transaction_isolation') = 'read committed'
              AND pg_catalog.current_setting('transaction_read_only') = 'off' AS allowed,
              pg_catalog.set_config('statement_timeout', ${String(limit)}, true)
            FROM pg_catalog.pg_roles r WHERE r.rolname = current_user`;
          if (role?.allowed !== true) throw new Error("Invalid change role or transaction");

          // 4. 역할 확인의 왕복 시간도 차감한다. 제한 설정 중 만료돼도 변경을 시작하지 않는다.
          const afterRole = remainingForChange(context, budget);
          if (afterRole < limit) {
            await client.$executeRaw`SELECT pg_catalog.set_config('statement_timeout', ${String(afterRole)}, true)`;
            remainingForChange(context, budget);
          }

          // 5. 함수 내부에서 지연 제약과 최종 권한·기한까지 검사한다. 뒤에 별도 업무 호출을 두지 않는다.
          const rows = await client.$queryRaw<{ result: Result }[]>(sql);
          remainingForChange(context, budget);
          if (rows.length !== 1 || !rows[0] || !Object.hasOwn(rows[0], "result")) throw new Error("Invalid change result");
          readyToCommit = true;
          return rows[0].result;
        }, { isolationLevel: "ReadCommitted", maxWait: remaining, timeout: remaining });
      } catch (error) {
        // 6. 함수 성공과 commit 확인을 구분한다. 응답이 불명확하면 자동 재실행하지 않는다.
        if (readyToCommit) throw new ChangeCommitUnknown();
        throw error;
      }
    });
  }
}

// 기능 : 연결 단절로 바깥 단계가 종료됐으면 지연된 응답이 다음 SQL로 이어지지 않게 합니다.
function remainingForChange(context: TransactionContext, budget: RequestTimeBudget): number {
  if (!isActiveStage(context, budget)) throw new Error("Closed protected change");
  return budget.remainingMs();
}
