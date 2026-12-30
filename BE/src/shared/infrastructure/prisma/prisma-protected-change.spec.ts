import { Prisma } from "@prisma/client";
import {
  ChangeCommitUnknown, type ProtectedChangeScope, type TransactionContext,
} from "@/shared/application/ports/transaction-manager.port";
import { PrismaProtectedChange } from "./prisma-protected-change";
import { queryProtectedRead } from "./prisma-protected-read";
import { PrismaTransactionManager, resolvePrismaTransactionalClient } from "./prisma-transaction-manager";
import type { PrismaService } from "./prisma.service";

const scope = { subject: Symbol("actor"), purpose: "probe", phase: "change" } as const;

// 기능 : 연결 획득·역할 검사·함수 호출·확정의 순서와 실패 시점을 제어합니다.
function setup() {
  const events: string[] = [];
  const client = {
    $executeRaw: jest.fn().mockResolvedValue(1),
    $queryRaw: jest.fn()
      .mockResolvedValueOnce([{ allowed: true }])
      .mockResolvedValueOnce([{ result: 1n }]),
  };
  const transaction = jest.fn(async (work: (connection: typeof client) => Promise<unknown>) => {
    // 1. 실제 호출 횟수를 기록하고 commit을 요청한 경우에만 완료 사건을 남긴다.
    events.push("begin");
    const result = await work(client);
    events.push("commit");
    return result;
  });
  const prisma = { $transaction: transaction } as unknown as PrismaService;
  const manager = new PrismaTransactionManager(prisma);
  const bind = jest.fn((_context: TransactionContext, input: { id: bigint }) => [input.id, 0n]);
  const entry = { purpose: scope.purpose, name: "apply_probe", bind };
  const runner = new PrismaProtectedChange<{ id: bigint }, bigint>(prisma, entry);
  return { runner, entry, manager, prisma, transaction, client, events, budget: manager.startBudget(100) };
}

describe("최소 실행 권한 변경 단계", () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it("입력과 진입점을 먼저 고정하고 한 번만 실행한 뒤 확정 결과를 돌려준다", async () => {
    const { runner, entry, transaction, client, budget, events } = setup();
    entry.name = "purge_probe";
    const input = { id: 41n };
    const result = runner.runChange(scope, budget, input);
    input.id = 42n;
    await expect(result).resolves.toBe(1n);
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: "ReadCommitted", maxWait: 100, timeout: 100,
    });
    expect(entry.bind).toHaveBeenCalledTimes(1);
    expect(client.$queryRaw).toHaveBeenCalledTimes(2);
    const sql: Prisma.Sql = client.$queryRaw.mock.calls[1][0];
    expect(sql.text).toBe('SELECT protected_api."apply_probe"($1,$2) AS result');
    expect(sql.values).toEqual([41n, 0n]);
    expect(events).toEqual(["begin", "commit"]);
  });

  it("허용하지 않은 단계·목적·주체·SQL 조각·다른 함수명은 풀 대기 전에 거절한다", async () => {
    const { runner, entry, prisma, transaction, budget } = setup();
    for (const invalid of [{ ...scope, phase: "snapshot" }, { ...scope, purpose: "cleanup" },
      { ...scope, subject: null }]) {
      await expect(runner.runChange(invalid as ProtectedChangeScope, budget, { id: 1n }))
        .rejects.toThrow("Invalid protected change scope");
    }
    expect(() => new PrismaProtectedChange(prisma, { ...entry, name: "other.apply" }))
      .toThrow("Invalid change entry");
    await expect(runner.runChange(scope, budget, { id: Prisma.sql`1` as unknown as bigint }))
      .rejects.toThrow("Invalid change argument");
    expect(transaction).not.toHaveBeenCalled();
  });

  it("변경 문맥은 일반 연결이나 읽기 문맥으로 바꿀 수 없고 중첩 실행도 막는다", async () => {
    const { runner, entry, manager, prisma, transaction, budget } = setup();
    const rejected: Promise<unknown>[] = [];
    entry.bind.mockImplementationOnce(context => {
      // 1. 어댑터는 내부 연결이나 별도의 변경 기회를 받지 못한다.
      expect(() => resolvePrismaTransactionalClient(prisma, context)).toThrow();
      rejected.push(expect(queryProtectedRead(context, { ...scope, phase: "snapshot" }, Prisma.sql`SELECT 1`))
        .rejects.toThrow("Invalid protected read context"));
      rejected.push(expect(runner.runChange(scope, manager.startBudget(50), { id: 2n }))
        .rejects.toThrow("Overlapping transaction"));
      return [1n, 0n];
    });
    await runner.runChange(scope, budget, { id: 1n });
    await Promise.all(rejected);
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it("획득 후 실제 잔여 시간만 전달하고 역할 검사에서 소진되면 변경하지 않는다", async () => {
    const { runner, client, transaction, budget } = setup();
    transaction.mockImplementationOnce(async work => {
      // 1. 풀 획득에 30ms가 소비된 뒤 역할 검사를 시작한다.
      jest.advanceTimersByTime(30);
      return work(client);
    });
    client.$queryRaw.mockReset().mockImplementationOnce(async () => {
      jest.advanceTimersByTime(70);
      return [{ allowed: true }];
    });
    await expect(runner.runChange(scope, budget, { id: 1n })).rejects.toThrow("budget exhausted");
    expect(client.$queryRaw).toHaveBeenCalledTimes(1);
    expect(client.$queryRaw.mock.calls[0][1]).toBe("70");
  });

  it("실행 자격 조회와 응답 대기에 든 시간도 변경 SQL의 제한에서 차감한다", async () => {
    const { runner, client, budget } = setup();
    client.$queryRaw.mockReset().mockImplementationOnce(async () => {
      // 1. 역할 판정과 응답에 60ms를 썼으면 변경 문장에는 40ms만 남는다.
      jest.advanceTimersByTime(60);
      return [{ allowed: true }];
    }).mockResolvedValueOnce([{ result: 1n }]);
    await expect(runner.runChange(scope, budget, { id: 1n })).resolves.toBe(1n);
    expect(client.$executeRaw).toHaveBeenCalledTimes(1);
    expect(client.$executeRaw.mock.calls[0][1]).toBe("40");
    expect(client.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(client.$queryRaw.mock.invocationCallOrder[1]!);
  });

  it("제한을 다시 설정하다 예산이 소진되면 변경 문장을 보내지 않는다", async () => {
    const { runner, client, budget } = setup();
    client.$queryRaw.mockReset().mockImplementationOnce(async () => {
      jest.advanceTimersByTime(60);
      return [{ allowed: true }];
    });
    client.$executeRaw.mockImplementationOnce(async () => {
      // 1. 잔여 제한을 설정하는 동안 40ms가 모두 지났다.
      jest.advanceTimersByTime(40);
      return 1;
    });
    await expect(runner.runChange(scope, budget, { id: 1n })).rejects.toThrow("budget exhausted");
    expect(client.$queryRaw).toHaveBeenCalledTimes(1);
    expect(client.$executeRaw).toHaveBeenCalledTimes(1);
  });

  it("실행기가 먼저 끊기면 뒤늦게 돌아온 역할 검사로 함수를 실행하지 않는다", async () => {
    const { runner, client, transaction, budget } = setup();
    let release!: () => void;
    let pending: Promise<unknown> | undefined;
    const gate = new Promise<void>(resolve => { release = resolve; });
    client.$queryRaw.mockReset().mockReturnValueOnce(gate.then(() => [{ allowed: true }]));
    transaction.mockImplementationOnce(async work => {
      // 1. 역할 검사 결과보다 먼저 연결 실패를 전달한다.
      pending = work(client);
      throw new Error("lost");
    });
    await expect(runner.runChange(scope, budget, { id: 1n })).rejects.toThrow("lost");
    release();
    await expect(pending).rejects.toThrow("Closed protected change");
    expect(client.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it("함수 성공 후 commit 응답이 사라지면 원문 없이 결과 불명으로 중단한다", async () => {
    const { runner, client, transaction, budget } = setup();
    transaction.mockImplementationOnce(async work => {
      // 1. 실행 성공과 commit 결과 수신 사이에서 연결을 끊는다.
      await work(client);
      throw new Error("private database detail");
    });
    await expect(runner.runChange(scope, budget, { id: 1n })).rejects.toBeInstanceOf(ChangeCommitUnknown);
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(client.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it("정상 commit 응답을 받은 뒤 예산이 소진돼도 확정을 미실행으로 바꾸지 않는다", async () => {
    const { runner, client, transaction, budget } = setup();
    transaction.mockImplementationOnce(async work => {
      // 1. 확정 응답 전송 중 시간이 다한 경우를 재현한다.
      const result = await work(client);
      jest.advanceTimersByTime(100);
      return result;
    });
    await expect(runner.runChange(scope, budget, { id: 1n })).resolves.toBe(1n);
    expect(() => budget.remainingMs()).toThrow("budget exhausted");
    expect(transaction).toHaveBeenCalledTimes(1);
  });
});
