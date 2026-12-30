export const TRANSACTION_MANAGER = Symbol("TRANSACTION_MANAGER");

// 역할 : TransactionContext 포트가 같은 원자적 작업에 참여하는 저장소 호출 범위를 표시합니다.
export interface TransactionContext {
  readonly transactionId: symbol;
}

// 역할 : TransactionManager 포트가 외부 의존성 또는 공통 기능에 대해 제공해야 하는 계약을 정의합니다.
export interface TransactionManager {
  // 기능 : 전달받은 비동기 작업을 트랜잭션 안에서 실행합니다.
  runInTransaction<T>(
    work: (context: TransactionContext) => Promise<T>,
    options?: { readonly timeoutMs: number }
  ): Promise<T>;
}

export const PROTECTED_TRANSACTION_MANAGER = Symbol("PROTECTED_TRANSACTION_MANAGER");

// 역할 : 한 요청의 대기·관찰·재인가·응답 준비가 공유하는 남은 시간을 제공합니다.
export interface RequestTimeBudget {
  // 기능 : 단조 시계 기준으로 남은 정수 밀리초를 반환하고 소진 시 실행을 중단합니다.
  remainingMs(): number;
}

// 역할 : 호출자가 검증한 주체의 불투명한 식별자와 보호 조회의 목적·단계를 묶습니다.
export interface ProtectedReadScope {
  // 한 요청의 관찰·재검사·재시도에서 검증한 동일 주체의 표지를 그대로 전달한다.
  readonly subject: symbol;
  readonly purpose: string;
  readonly phase: "snapshot" | "recheck";
}

// 역할 : 기존 일반 호출과 구분하여 요청 예산 안에서 읽기 전용 단계를 실행합니다.
export interface ProtectedTransactionManager {
  // 기능 : 요청 진입 시 한 번 시작하여 후속 단계와 허용된 재시도에도 같은 예산을 전달합니다.
  startBudget(timeoutMs: number): RequestTimeBudget;

  // 기능 : application이 선택한 한 단계가 종료되고 연결이 반납된 후에만 결과를 돌려줍니다.
  runProtectedRead<T>(
    scope: ProtectedReadScope,
    budget: RequestTimeBudget,
    work: (context: TransactionContext) => Promise<T>
  ): Promise<T>;
}
