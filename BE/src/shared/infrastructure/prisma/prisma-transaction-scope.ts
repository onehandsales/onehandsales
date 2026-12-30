import { AsyncLocalStorage } from "node:async_hooks";
import type {
  ProtectedChangeScope,
  ProtectedReadScope,
  RequestTimeBudget,
  TransactionContext,
} from "@/shared/application/ports/transaction-manager.port";

const current = new AsyncLocalStorage<TransactionContext | "legacy">();
// 연결을 반납해도 최초 주체는 요청 예산과 함께 유지한다. 실제 권한은 각 단계에서 다시 확인한다.
const requests = new WeakMap<RequestTimeBudget, { subject?: symbol; active: TransactionContext | null }>();

// 기능 : 기존 호출끼리의 동작은 유지하고 보호 조회·변경에서 기본 연결로 빠지는 것을 막습니다.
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

// 기능 : 외부 트랜잭션이 먼저 끝난 경우 지연된 콜백과 이전 단계의 문맥을 차단합니다.
export function isActiveStage(context: TransactionContext, budget: RequestTimeBudget): boolean {
  return current.getStore() === context && requests.get(budget)?.active === context;
}

// 기능 : 읽기와 변경이 요청의 주체·시간·연결 한도를 공유하도록 발급부터 반납까지 감쌉니다.
export async function withProtectedStage<T>(
  scope: ProtectedReadScope | ProtectedChangeScope,
  budget: RequestTimeBudget,
  execute: (context: TransactionContext) => Promise<T>
): Promise<T> {
  // 1. 같은 요청의 두 단계가 한꺼번에 연결을 빌리거나 서로 다른 주체를 쓰지 못하게 한다.
  const request = requests.get(budget);
  if (!request) throw new Error("Invalid request budget");
  if (current.getStore() || request.active) throw new Error("Overlapping transaction");
  if (request.subject !== undefined && request.subject !== scope.subject) {
    throw new Error(scope.phase === "change" ? "Protected change subject changed" : "Protected read subject changed");
  }
  budget.remainingMs();
  const context = Object.freeze({ transactionId: Symbol(scope.phase) });
  request.subject = scope.subject;
  request.active = context;
  try {
    // 2. 지연 실행되는 반환값까지 문맥 안에서 기다리고 연결 반납 뒤에만 점유를 해제한다.
    return await current.run(context, async () => await execute(context));
  } finally {
    request.active = null;
  }
}
