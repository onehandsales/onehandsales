import { Test } from "@nestjs/testing";
import { Prisma } from "@prisma/client";
import {
  PROTECTED_TRANSACTION_MANAGER,
  TRANSACTION_MANAGER,
  type ProtectedReadScope,
  type ProtectedTransactionManager,
  type TransactionContext,
} from "@/shared/application/ports/transaction-manager.port";
import { PrismaInfrastructureModule } from "./prisma-infrastructure.module";
import { queryProtectedRead } from "./prisma-protected-read";
import {
  PrismaReadSnapshotRunner,
  PrismaTransactionManager,
  resolvePrismaReadContext,
  resolvePrismaTransactionalClient,
} from "./prisma-transaction-manager";
import { PrismaService } from "./prisma.service";

const snapshot = { subject: Symbol("principal"), purpose: "summary", phase: "snapshot" } as const;
const recheck = { ...snapshot, phase: "recheck" } as const;
const statement = Prisma.sql`SELECT ${true} AS allowed`;

// 기능 : 실제 시간 지연 없이 동시에 진행 중인 요청의 재개 순서를 제어합니다.
function signal<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(resume => { resolve = resume; });
  return { promise, resolve };
}

// 기능 : Prisma의 지연 실행처럼 반환값을 기다리는 순간에만 작업을 시작합니다.
function lazyResult<T>(start: () => Promise<T>): Promise<T> {
  const pending: PromiseLike<T> = {
    // 기능 : 대기자가 등록된 문맥에서 실제 작업을 실행해 성공과 실패를 그대로 전달합니다.
    then: (resolve, reject) => start().then(resolve, reject),
  };
  return pending as Promise<T>;
}

// 기능 : 잠금 없이 두 시점의 결과를 독립적으로 바꿀 수 있도록 연결마다 가짜 응답을 둡니다.
function fakeConnection() {
  return {
    $executeRaw: jest.fn().mockResolvedValue(0),
    $executeRawUnsafe: jest.fn().mockResolvedValue(0),
    $queryRaw: jest.fn().mockResolvedValue([{ allowed: true }]),
  };
}

// 기능 : 연결 획득·반납과 SQL 대기를 가짜 시계로 구분하여 관찰합니다.
function setup() {
  const events: string[] = [];
  const wait = { acquire: 0, release: 0 };
  const clients = [fakeConnection(), fakeConnection()] as const;
  let next = 0;
  const pool = {
    // 기능 : 실제 연결 없이 대기 및 콜백 종료 후 반납 시점을 재현합니다.
    $transaction: jest.fn(async (
      work: (client: ReturnType<typeof fakeConnection>) => Promise<unknown>,
      options?: { isolationLevel?: string; maxWait?: number; timeout?: number }
    ) => {
      // 1. 각 단계의 client를 따로 할당하고 풀 획득 시간을 먼저 소비한다.
      const client = clients[next++];
      if (!client) throw new Error("Unexpected transaction");
      const isolation = options?.isolationLevel ?? "legacy";
      events.push("acquire " + isolation);
      jest.advanceTimersByTime(wait.acquire);
      try {
        return await work(client);
      } finally {
        // 2. 성공·실패와 관계없이 연결을 반환할 때까지의 시간을 센다.
        jest.advanceTimersByTime(wait.release);
        events.push("release " + isolation);
      }
    }),
  };
  const prisma = pool as unknown as PrismaService;
  const manager = new PrismaTransactionManager(prisma);
  return { manager, prisma, pool, events, wait, first: clients[0], second: clients[1] };
}

// 기능 : 조회 결과를 공개하기 전에 같은 요청의 별도 최신 판정이 필요한 상황을 재현합니다.
async function readAllowed(context: TransactionContext, scope: ProtectedReadScope) {
  const rows = await queryProtectedRead<{ allowed: boolean }[]>(context, scope, statement);
  return rows[0]?.allowed === true;
}

describe("보호 조회 문맥과 요청 시간 예산", () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it("기본 연결을 열지 않고 기존 관리자와 보호 포트를 같은 어댑터로 조립한다", async () => {
    const module = await Test.createTestingModule({ imports: [PrismaInfrastructureModule] })
      .overrideProvider(PrismaService).useValue({}).compile();
    try {
      const manager = module.get<ProtectedTransactionManager>(PROTECTED_TRANSACTION_MANAGER);
      expect(manager).toBe(module.get(TRANSACTION_MANAGER));
      expect(manager.startBudget(100).remainingMs()).toBe(100);
    } finally {
      await module.close();
    }
  });

  it("RR을 반납한 뒤 별도 RC의 현재 거절을 채택하고 대기·SQL·반납 시간을 누적한다", async () => {
    const { manager, pool, events, wait, first, second } = setup();
    const budget = manager.startBudget(100);
    wait.acquire = 7;
    wait.release = 3;
    second.$queryRaw.mockResolvedValue([{ allowed: false }]);
    let observed: TransactionContext | undefined;

    // 1. 최초 관찰 안에서 두 문장은 같은 연결을 쓰되 남은 SQL 시간은 감소한다.
    const visible = await manager.runProtectedRead(snapshot, budget, async context => {
      observed = context;
      expect(first.$executeRaw).toHaveBeenCalledWith(["SET TRANSACTION READ ONLY"]);
      expect(await readAllowed(context, snapshot)).toBe(true);
      jest.advanceTimersByTime(12);
      return readAllowed(context, snapshot);
    });
    expect(visible).toBe(true);
    expect(first.$queryRaw.mock.calls).toEqual([
      [["SELECT set_config('statement_timeout', ", ", true)"], "93"], [statement],
      [["SELECT set_config('statement_timeout', ", ", true)"], "81"], [statement],
    ]);

    // 2. 두 단계 사이의 처리 시간까지 뺀 후 현재 접근을 다시 판정한다.
    jest.advanceTimersByTime(8);
    const allowed = await manager.runProtectedRead(recheck, budget, async context => {
      expect(context).not.toBe(observed);
      expect(second.$executeRaw).toHaveBeenCalledWith(["SET TRANSACTION READ ONLY"]);
      return readAllowed(context, recheck);
    });
    expect(allowed).toBe(false);
    expect(events).toEqual([
      "acquire RepeatableRead", "release RepeatableRead",
      "acquire ReadCommitted", "release ReadCommitted",
    ]);
    expect(pool.$transaction.mock.calls.map(call => call[1])).toEqual([
      { isolationLevel: "RepeatableRead", maxWait: 100, timeout: 100 },
      { isolationLevel: "ReadCommitted", maxWait: 70, timeout: 70 },
    ]);
    expect(second.$queryRaw.mock.calls[0]?.[1]).toBe("63");
    expect(budget.remainingMs()).toBe(60);
  });

  it("누락·복제·원시 연결·다른 주체·목적·단계는 SQL 실행 전에 거부한다", async () => {
    const { manager, prisma, first } = setup();
    const scope: ProtectedReadScope = { ...snapshot };
    await manager.runProtectedRead(scope, manager.startBudget(100), async context => {
      // 1. 발급 후 외부 입력을 변경해도 이미 확인한 허용 범위는 유지한다.
      Object.assign(scope, { phase: "recheck" });
      for (const invalid of [undefined, null, { ...context }, first]) {
        await expect(readAllowed(invalid as TransactionContext, snapshot))
          .rejects.toThrow("Invalid protected read context");
      }
      for (const invalid of [scope, { ...snapshot, subject: Symbol("principal") },
        { ...snapshot, purpose: "another" }]) {
        await expect(readAllowed(context, invalid)).rejects.toThrow("Invalid protected read context");
      }
      // 2. 일반 해석기를 통한 기본 연결 복귀와 보호 client 반출도 차단한다.
      expect(() => resolvePrismaTransactionalClient(prisma)).toThrow("Protected read");
      expect(() => resolvePrismaReadContext(context)).toThrow("Protected read");
      expect(first.$queryRaw).not.toHaveBeenCalled();
      expect(await readAllowed(context, snapshot)).toBe(true);
    });
  });

  it("같은 단계의 독립 요청끼리도 살아 있는 문맥을 바꿔 쓸 수 없다", async () => {
    const { manager, first, second } = setup();
    const entered = signal<TransactionContext>();
    const release = signal<void>();
    const a = manager.runProtectedRead(snapshot, manager.startBudget(100), async context => {
      // 1. 별도 요청이 접근할 때까지 첫 요청의 연결을 유지한다.
      entered.resolve(context);
      await release.promise;
      return readAllowed(context, snapshot);
    });
    const other = await entered.promise;
    try {
      await manager.runProtectedRead(snapshot, manager.startBudget(100), async context => {
        // 2. 같은 주체·목적이라도 자기 연결 외의 문맥을 사용하지 못한다.
        await expect(readAllowed(other, snapshot)).rejects.toThrow("Invalid protected read context");
        expect(first.$queryRaw).not.toHaveBeenCalled();
        return readAllowed(context, snapshot);
      });
    } finally {
      release.resolve();
      await a;
    }
    expect(first.$queryRaw).toHaveBeenCalledTimes(2);
    expect(second.$queryRaw).toHaveBeenCalledTimes(2);
    await expect(readAllowed(other, snapshot)).rejects.toThrow("Invalid protected read context");
  });

  it("보호·일반 runner 사이의 중첩은 두 번째 연결을 빌리기 전에 막는다", async () => {
    const { manager, pool, prisma } = setup();
    const budget = manager.startBudget(100);
    const legacy = new PrismaReadSnapshotRunner(prisma);
    const work = jest.fn();
    await manager.runProtectedRead(snapshot, budget, async context => {
      // 1. 새 예산을 만들어도 이미 소유한 연결에서 다른 단계를 열 수 없다.
      await expect(manager.runProtectedRead(recheck, manager.startBudget(100), work))
        .rejects.toThrow("Overlapping transaction");
      await expect(manager.runInTransaction(work)).rejects.toThrow("Protected read");
      await expect(legacy.run(work)).rejects.toThrow("Protected read");
      return readAllowed(context, snapshot);
    });
    expect(work).not.toHaveBeenCalled();
    expect(pool.$transaction).toHaveBeenCalledTimes(1);

    // 2. 일반 트랜잭션이 먼저 열린 경우도 보호 조회를 중첩하지 않는다.
    await manager.runInTransaction(async () => {
      // 1. 보호 조회의 연결을 추가 획득하지 않는다.
      await expect(manager.runProtectedRead(snapshot, budget, work))
        .rejects.toThrow("Overlapping transaction");
    });
    expect(pool.$transaction).toHaveBeenCalledTimes(2);
    expect(work).not.toHaveBeenCalled();
  });

  it("앞 단계의 콜백이 끝나도 연결 반납 전에는 같은 요청에서 다음 단계를 시작하지 않는다", async () => {
    const { manager, pool, first } = setup();
    const budget = manager.startBudget(100);
    const returning = signal<void>();
    const released = signal<void>();
    pool.$transaction.mockImplementationOnce(async work => {
      // 1. 콜백 종료와 트랜잭션 완료 사이에 별도 지연을 둔다.
      const result = await work(first);
      returning.resolve();
      await released.promise;
      return result;
    });
    const rr = manager.runProtectedRead(snapshot, budget, context => readAllowed(context, snapshot));
    await returning.promise;
    try {
      await expect(manager.runProtectedRead(recheck, budget, jest.fn()))
        .rejects.toThrow("Overlapping transaction");
      expect(pool.$transaction).toHaveBeenCalledTimes(1);
    } finally {
      released.resolve();
      await rr;
    }
  });

  it("호출자가 지연 평가되는 조회를 반환해도 최종 대조를 현재 연결에서 실행한다", async () => {
    const { manager, first } = setup();
    const result = manager.runProtectedRead(recheck, manager.startBudget(100), context =>
      lazyResult(() => readAllowed(context, recheck))
    );
    await expect(result).resolves.toBe(true);
    expect(first.$queryRaw).toHaveBeenCalledWith(statement);
  });

  it("보호 콜백의 지연 실행도 일반 저장소의 기본 연결을 받을 수 없다", async () => {
    const { manager, prisma } = setup();
    const result = manager.runProtectedRead(snapshot, manager.startBudget(100), () =>
      lazyResult(async () => resolvePrismaTransactionalClient(prisma))
    );
    await expect(result).rejects.toThrow("Protected read requires its own context");
  });

  it.each(["일반", "기존 RR"])("%s 콜백의 지연 실행도 보호 단계를 중첩할 수 없다", async mode => {
    const { manager, prisma, pool } = setup();
    const legacy = new PrismaReadSnapshotRunner(prisma);
    // 기능 : 바깥 콜백의 반환값을 기다릴 때 두 번째 연결 획득을 시도합니다.
    const nested = () => lazyResult(() =>
      manager.runProtectedRead(snapshot, manager.startBudget(100), jest.fn())
    );
    const result = mode === "일반" ? manager.runInTransaction(nested) : legacy.run(nested);
    await expect(result).rejects.toThrow("Overlapping transaction");
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
  });

  it("관찰이 끝나도 같은 요청의 최종 대조를 다른 주체의 허용으로 바꿀 수 없다", async () => {
    const { manager, pool } = setup();
    const budget = manager.startBudget(100);
    const other = { ...recheck, subject: Symbol("principal") };
    await manager.runProtectedRead(snapshot, budget, context => readAllowed(context, snapshot));

    // 1. 호출자와 저장소가 함께 다른 주체를 넘겨도 두 번째 연결을 열지 않는다.
    await expect(manager.runProtectedRead(other, budget, context => readAllowed(context, other)))
      .rejects.toThrow("Protected read subject changed");
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
    // 2. 원래 주체는 같은 예산에서 여전히 현재 권한을 검사할 수 있다.
    await expect(manager.runProtectedRead(recheck, budget, context => readAllowed(context, recheck)))
      .resolves.toBe(true);
  });

  it("읽기 전용 설정 실패 시 업무를 시작하지 않고 연결을 반환한다", async () => {
    const { manager, events, first, pool } = setup();
    const failure = new Error("read only unavailable");
    first.$executeRaw.mockRejectedValueOnce(failure);
    const work = jest.fn();
    await expect(manager.runProtectedRead(snapshot, manager.startBudget(100), work)).rejects.toBe(failure);
    expect(work).not.toHaveBeenCalled();
    expect(first.$queryRaw).not.toHaveBeenCalled();
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
    expect(events).toEqual(["acquire RepeatableRead", "release RepeatableRead"]);
  });

  it("콜백 실패를 보존하고 지연된 자식 작업에서도 반납한 연결을 다시 사용하지 않는다", async () => {
    const { manager, events, first } = setup();
    const budget = manager.startBudget(100);
    const failure = new Error("callback failed");
    const after = signal<void>();
    let late: Promise<boolean> | undefined;
    await expect(manager.runProtectedRead(snapshot, budget, async context => {
      // 1. 비동기 문맥을 물려받았으나 반납 이후 실행되는 조회를 만든다.
      late = after.promise.then(() => readAllowed(context, snapshot));
      throw failure;
    })).rejects.toBe(failure);
    after.resolve();
    await expect(late).rejects.toThrow("Invalid protected read context");
    expect(first.$queryRaw).not.toHaveBeenCalled();
    expect(events).toEqual(["acquire RepeatableRead", "release RepeatableRead"]);
    await expect(manager.runProtectedRead(snapshot, budget, context => readAllowed(context, snapshot)))
      .resolves.toBe(true);
  });

  it("최종 대조는 생략하거나 여러 업무 문장으로 나눌 수 없다", async () => {
    const { manager, second } = setup();
    const budget = manager.startBudget(100);
    await expect(manager.runProtectedRead(recheck, budget, async () => true))
      .rejects.toThrow("Incomplete protected read");
    await expect(manager.runProtectedRead(recheck, budget, async context => {
      // 1. 같은 문장도 다시 실행하면 다른 시점의 성공을 섞을 수 있다.
      await readAllowed(context, recheck);
      return readAllowed(context, recheck);
    })).rejects.toThrow("Unexpected additional query");
    expect(second.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it.each([0, -1, 0.5, NaN, Infinity, 2_147_483_648])("잘못된 제한 %s을 거부한다", ms => {
    const { manager } = setup();
    expect(() => manager.startBudget(ms)).toThrow("Invalid request timeout");
  });

  it("잘못된 단계·빈 목적·주체 누락은 연결 획득 전에 거부한다", async () => {
    const { manager, pool } = setup();
    const budget = manager.startBudget(100);
    for (const scope of [{ ...snapshot, phase: "write" }, { ...snapshot, purpose: " " },
      { ...snapshot, subject: undefined }]) {
      await expect(manager.runProtectedRead(scope as ProtectedReadScope, budget, jest.fn()))
        .rejects.toThrow("Invalid protected read scope");
    }
    expect(pool.$transaction).not.toHaveBeenCalled();
  });

  it("풀 획득에 예산을 다 쓰면 설정·업무·후속 실행이 모두 0회다", async () => {
    const { manager, pool, wait, first } = setup();
    const budget = manager.startBudget(10);
    wait.acquire = 10;
    const work = jest.fn();
    await expect(manager.runProtectedRead(snapshot, budget, work)).rejects.toThrow("budget exhausted");
    await expect(manager.runProtectedRead(recheck, budget, work)).rejects.toThrow("budget exhausted");
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
    expect(first.$executeRaw).not.toHaveBeenCalled();
    expect(work).not.toHaveBeenCalled();
  });

  it("제한 설정 대기 중 소진되면 업무 SQL을 보내지 않는다", async () => {
    const { manager, first } = setup();
    first.$queryRaw.mockImplementationOnce(async () => jest.advanceTimersByTime(10));
    await expect(manager.runProtectedRead(snapshot, manager.startBudget(10),
      context => readAllowed(context, snapshot))).rejects.toThrow("budget exhausted");
    expect(first.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it("잔여 시간 안에 반납하지 못하면 관찰 결과를 버리고 재시도하지 않는다", async () => {
    const { manager, pool, wait } = setup();
    const budget = manager.startBudget(10);
    wait.release = 10;
    await expect(manager.runProtectedRead(snapshot, budget, context => readAllowed(context, snapshot)))
      .rejects.toThrow("budget exhausted");
    await expect(manager.runProtectedRead(snapshot, budget, jest.fn())).rejects.toThrow("budget exhausted");
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
  });

  it("연결 단절을 업무 실패나 View 오류로 바꾸거나 자동 재실행하지 않는다", async () => {
    const { manager, pool } = setup();
    const failure = { code: "P2028" };
    pool.$transaction.mockRejectedValueOnce(failure);
    await expect(manager.runProtectedRead(snapshot, manager.startBudget(100), jest.fn()))
      .rejects.toBe(failure);
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
  });

  it("예산의 복사본으로 앞 단계의 연결 점유 검사를 우회할 수 없다", async () => {
    const { manager, pool } = setup();
    const budget = manager.startBudget(100);
    await expect(manager.runProtectedRead(snapshot, { ...budget }, jest.fn()))
      .rejects.toThrow("Invalid request budget");
    expect(pool.$transaction).not.toHaveBeenCalled();
  });

  it("트랜잭션이 먼저 종료되면 늦게 끝난 READ ONLY 설정이 콜백을 열지 않는다", async () => {
    const { manager, pool, first } = setup();
    const ready = signal<void>();
    const work = jest.fn();
    const failure = new Error("connection lost");
    let detached: Promise<unknown> | undefined;
    first.$executeRaw.mockReturnValueOnce(ready.promise);
    pool.$transaction.mockImplementationOnce(async callback => {
      // 1. 설정 응답을 기다리는 동안 외부 트랜잭션이 먼저 실패한다.
      detached = callback(first);
      throw failure;
    });
    await expect(manager.runProtectedRead(snapshot, manager.startBudget(100), work))
      .rejects.toBe(failure);
    ready.resolve();
    await expect(detached).rejects.toThrow("Closed protected read");
    expect(work).not.toHaveBeenCalled();
  });

  it("최종 SQL 실패를 잡아도 같은 RC에서 재실행하거나 성공으로 바꿀 수 없다", async () => {
    const { manager, first } = setup();
    const failure = new Error("query failed");
    first.$queryRaw.mockResolvedValueOnce([]).mockRejectedValueOnce(failure);
    await expect(manager.runProtectedRead(recheck, manager.startBudget(100), async context => {
      // 1. 실패를 삼킨 저장소가 재시도하거나 빈 성공으로 반환하는 경우도 대조한다.
      await expect(readAllowed(context, recheck)).rejects.toBe(failure);
      await expect(readAllowed(context, recheck)).rejects.toThrow("Unexpected additional query");
      return true;
    })).rejects.toThrow("Incomplete protected read");
    expect(first.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it("마지막 업무 SQL이 예산을 소진하면 결과를 반환하거나 이어서 조회하지 않는다", async () => {
    const { manager, first } = setup();
    first.$queryRaw.mockResolvedValueOnce([]).mockImplementationOnce(async () => {
      jest.advanceTimersByTime(10);
      return [{ allowed: true }];
    });
    await expect(manager.runProtectedRead(snapshot, manager.startBudget(10), async context => {
      // 1. 늦은 응답의 성공값이 두 번째 조회를 유발하는지 확인한다.
      await readAllowed(context, snapshot);
      return readAllowed(context, snapshot);
    })).rejects.toThrow("budget exhausted");
    expect(first.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it("한 연결에 두 조회를 겹치거나 미완료 조회를 남기고 반환할 수 없다", async () => {
    const { manager, first } = setup();
    const ready = signal<void>();
    first.$queryRaw.mockReturnValueOnce(ready.promise);
    let pending: Promise<boolean> | undefined;
    await expect(manager.runProtectedRead(snapshot, manager.startBudget(100), async context => {
      // 1. 첫 문장의 제한 설정이 끝나기 전에 두 번째 호출과 조기 반환을 시도한다.
      pending = readAllowed(context, snapshot);
      await expect(readAllowed(context, snapshot)).rejects.toThrow("Unexpected additional query");
      return true;
    })).rejects.toThrow("Incomplete protected read");
    // 2. 연결 반납 후 설정이 끝나더라도 업무 SQL은 전송되지 않는다.
    ready.resolve();
    await expect(pending).rejects.toThrow("Closed protected read");
    expect(first.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it("시스템 시각을 되돌려도 요청 예산이 늘어나지 않는다", async () => {
    const { manager, pool } = setup();
    const budget = manager.startBudget(20);
    jest.advanceTimersByTime(15);
    jest.setSystemTime(0);
    expect(budget.remainingMs()).toBe(5);
    jest.advanceTimersByTime(5);
    await expect(manager.runProtectedRead(snapshot, budget, jest.fn())).rejects.toThrow("budget exhausted");
    expect(pool.$transaction).not.toHaveBeenCalled();
  });
});
