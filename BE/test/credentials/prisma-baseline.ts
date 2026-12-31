import { ChangeCommitUnknown, type ProtectedChangeRunner, type ProtectedChangeScope,
  type RequestTimeBudget } from "@/shared/application/ports/transaction-manager.port";
import { isActiveStage, withProtectedStage } from "@/shared/infrastructure/prisma/prisma-transaction-scope";
import type { PrismaService } from "@/shared/infrastructure/prisma/prisma.service";
import type { Target } from "./migration";

// 역할 : 한시적 로그인으로 고정한 이행 연결 어댑터. 일반 writer의 진입 함수를 확장하지 않는다.
export class PrismaBaseline implements ProtectedChangeRunner<Target, number> {
  // 기능 : 격리 이행 풀만 주입받는다.
  constructor(private readonly pool: PrismaService) {}

  // 기능 : 계정 한 개의 보호 변경만 실행하고 지연 검사 이후에는 추가 SQL 없이 확정한다.
  runChange(scope: ProtectedChangeScope, budget: RequestTimeBudget, input: Target): Promise<number> {
    const { run, account } = input;
    if (scope.purpose !== "baseline" || scope.phase !== "change" || typeof scope.subject !== "symbol") {
      throw Error("Invalid migration scope");
    }
    return withProtectedStage({ ...scope }, budget, async context => {
      // 1. 풀 획득과 역할 확인에 소요된 시간도 한 문맥의 예산에서 공제한다.
      // 기능 : 종료된 T의 지연 작업은 추가 쿼리를 실행하지 않는다.
      function remaining() {
        if (!isActiveStage(context, budget)) throw Error("Closed migration");
        return budget.remainingMs();
      }
      const timeout = remaining();
      let committing = false;
      try {
        return await this.pool.$transaction(async tx => {
          remaining();
          await tx.$executeRaw`SET LOCAL search_path=pg_catalog,pg_temp`;
          remaining();
          const [role] = await tx.$queryRaw<{ ok: boolean }[]>`
            SELECT current_user=session_user AND session_user='oh_migrator'
              AND current_setting('transaction_isolation')='read committed'
              AND current_setting('transaction_read_only')='off'
              AND EXISTS (SELECT FROM pg_stat_get_activity(pg_backend_pid()) a
                JOIN pg_roles r ON r.oid=a.usesysid WHERE r.rolname=session_user AND r.rolcanlogin) AS ok,
              set_config('statement_timeout',${String(remaining())},true)`;
          if (role?.ok !== true) throw Error("Invalid migration login");
          await tx.$executeRaw`SELECT set_config('statement_timeout',${String(remaining())},true)`;
          // 2. 대상·실행 번호만 바인딩한다. 최종 검사는 함수 내부의 새 SQL이 담당한다.
          remaining();
          const [row] = await tx.$queryRaw<{ events: number }[]>`
            SELECT protected_api.baseline(${run}::uuid,${account}::uuid) AS events`;
          remaining();
          if (!row || !Number.isSafeInteger(row.events) || row.events < 0) throw Error("Invalid migration result");
          committing = true;
          return row.events;
        }, { isolationLevel: "ReadCommitted", timeout, maxWait: timeout });
      } catch (error) {
        if (committing) throw new ChangeCommitUnknown();
        throw error;
      }
    });
  }
}
