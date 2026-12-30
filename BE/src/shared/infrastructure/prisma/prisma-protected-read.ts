import { AsyncLocalStorage } from "node:async_hooks";
import type { Prisma } from "@prisma/client";
import type {
  ProtectedReadScope,
  RequestTimeBudget,
  TransactionContext,
} from "@/shared/application/ports/transaction-manager.port";
import type { PrismaService } from "./prisma.service";

// 역할 : 발급한 문맥의 실제 연결을 해당 콜백의 비동기 흐름에만 보관합니다.
interface ReadSession {
  readonly context: TransactionContext;
  readonly scope: ProtectedReadScope;
  readonly budget: RequestTimeBudget;
  client: Prisma.TransactionClient | null;
  query: "idle" | "running" | "completed" | "failed";
}

const current = new AsyncLocalStorage<ReadSession | "legacy">();
// 연결을 반납해도 최초 주체는 요청 예산과 함께 유지한다. 실제 권한은 각 단계에서 다시 확인한다.
const requests = new WeakMap<RequestTimeBudget, { subject?: symbol; active: ReadSession | null }>();

// 기능 : 획득·설정·조회 대기 중에 트랜잭션이 먼저 종료됐으면 이전 비동기 작업을 재개하지 않습니다.
function remainingInSession(session: ReadSession): number {
  if (requests.get(session.budget)?.active !== session || !session.client) {
    throw new Error("Closed protected read");
  }
  return session.budget.remainingMs();
}

// 기능 : 기존 호출끼리의 동작은 유지하고 보호 조회에서 기본 연결로 빠지는 것을 막습니다.
export function assertLegacyAccess(): void {
  const active = current.getStore();
  if (active && active !== "legacy") throw new Error("Protected read requires its own context");
}

// 기능 : 일반 트랜잭션 콜백에서도 새 보호 단계를 열어 두 연결을 점유하지 못하게 합니다.
export function runLegacyWork<T>(
  work: (context: TransactionContext) => Promise<T>,
  context: TransactionContext
): Promise<T> {
  assertLegacyAccess();
  // 1. 지연 실행되는 반환값도 일반 연결의 중첩 제한 안에서 기다린다.
  return current.run("legacy", async () => await work(context));
}

// 기능 : 풀 대기부터 응답 준비까지 동일한 종료 시각을 사용하며 0ms를 무제한 SQL로 넘기지 않습니다.
export function startRequestBudget(timeoutMs: number): RequestTimeBudget {
  // 1. PostgreSQL statement_timeout이 표현하는 양의 정수 밀리초만 허용한다.
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2_147_483_647) {
    throw new RangeError("Invalid request timeout");
  }
  const deadline = performance.now() + timeoutMs;
  const budget = Object.freeze({
    // 기능 : 단계마다 한도를 갱신하지 않고 실제로 남은 시간만 계산합니다.
    remainingMs(): number {
      const ms = Math.floor(deadline - performance.now());
      if (ms < 1) throw new Error("Request time budget exhausted");
      return ms;
    },
  });
  requests.set(budget, { active: null });
  return budget;
}

// 기능 : 같은 요청의 앞 단계가 연결을 반납할 때까지 다음 보호 조회를 거절합니다.
export async function runPrismaProtectedRead<T>(
  prisma: PrismaService,
  scope: ProtectedReadScope,
  budget: RequestTimeBudget,
  work: (context: TransactionContext) => Promise<T>
): Promise<T> {
  // 1. 풀 대기 전에 허용 범위를 복사한다. 잠금·변경 단계는 읽기 전용 경로로 열 수 없다.
  const request = requests.get(budget);
  if (!request) throw new Error("Invalid request budget");
  const { phase, subject, purpose } = scope;
  if (current.getStore() || request.active) throw new Error("Overlapping transaction");
  if (
    (phase !== "snapshot" && phase !== "recheck") ||
    typeof subject !== "symbol" || typeof purpose !== "string" || !purpose.trim()
  ) {
    throw new Error("Invalid protected read scope");
  }
  if (request.subject !== undefined && request.subject !== subject) {
    throw new Error("Protected read subject changed");
  }
  const session: ReadSession = {
    context: Object.freeze({ transactionId: Symbol(phase) }),
    scope: { phase, subject, purpose },
    budget,
    client: null,
    query: "idle",
  };
  const remaining = budget.remainingMs();
  request.subject = subject;
  request.active = session;
  try {
    // 2. 격리 수준은 단계로 결정하고 풀 획득에 소비한 시간도 다시 차감한다.
    const result = await prisma.$transaction(async client => {
      session.client = client;
      try {
        remainingInSession(session);
        await client.$executeRaw`SET TRANSACTION READ ONLY`;
        remainingInSession(session);

        // 3. 지연 실행되는 반환값까지 보호 문맥 안에서 기다린 후 최종 대조 한 문장의 완료를 확인한다.
        const value = await current.run(session, async () => await work(session.context));
        if (
          session.query === "running" || session.query === "failed" ||
          (phase === "recheck" && session.query !== "completed")
        ) {
          throw new Error("Incomplete protected read");
        }
        remainingInSession(session);
        return value;
      } finally {
        // 4. 콜백을 떠난 지연 작업은 같은 비동기 흐름이어도 연결을 다시 쓸 수 없다.
        session.client = null;
      }
    }, {
      isolationLevel: phase === "snapshot" ? "RepeatableRead" : "ReadCommitted",
      maxWait: remaining,
      timeout: remaining,
    });

    // 5. 연결 반환 중 시간이 다한 경우에도 다음 단계나 본문 반환을 허용하지 않는다.
    budget.remainingMs();
    return result;
  } finally {
    session.client = null;
    request.active = null;
  }
}

// 기능 : 소유 저장소가 고정 SQL과 바인딩을 전달하면 수명과 목적을 대조하고 한 문장만 실행합니다.
export async function queryProtectedRead<T>(
  context: TransactionContext,
  expected: ProtectedReadScope,
  statement: Prisma.Sql
): Promise<T> {
  // 1. 명시적으로 전달받은 원 객체와 현재 실행 흐름을 모두 확인한다. 원시 client를 반환하지 않는다.
  const session = current.getStore();
  if (
    !session || session === "legacy" || !session.client || session.context !== context ||
    session.scope.phase !== expected.phase || session.scope.subject !== expected.subject ||
    session.scope.purpose !== expected.purpose
  ) {
    throw new Error("Invalid protected read context");
  }
  if (
    session.query === "running" || session.query === "failed" ||
    (session.scope.phase === "recheck" && session.query === "completed")
  ) {
    throw new Error("Unexpected additional query");
  }

  // 2. 한 연결의 제한 시간 변경과 업무 SQL이 다른 호출과 섞이지 않게 한다.
  session.query = "running";
  try {
    const remaining = remainingInSession(session);
    await session.client.$queryRaw`SELECT set_config('statement_timeout', ${String(remaining)}, true)`;
    remainingInSession(session);
    const result = await session.client.$queryRaw<T>(statement);
    remainingInSession(session);
    session.query = "completed";
    return result;
  } catch (error) {
    // 3. 저장소가 오류를 잡더라도 실패한 단계를 재실행하거나 정상 결과로 확정할 수 없다.
    session.query = "failed";
    throw error;
  }
}
