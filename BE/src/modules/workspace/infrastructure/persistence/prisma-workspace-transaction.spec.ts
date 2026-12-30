import type { TransactionContext } from "@/shared/application/ports/transaction-manager.port";
import { PrismaTransactionManager } from "@/shared/infrastructure/prisma/prisma-transaction-manager";
import type { PrismaService } from "@/shared/infrastructure/prisma/prisma.service";
import { PrismaWorkspaceCommandRepository } from "./prisma-workspace-command.repository";
import { PrismaWorkspaceSnapshotQueryRepository } from "./prisma-workspace-snapshot-query.repository";

const input = {
  name: "Workspace",
  ownerUserId: "user-1",
  ownerDisplayName: null,
  ownerEmail: null,
  now: new Date("2026-12-30T00:00:00Z"),
};

// 기능 : 기본 연결과 트랜잭션 연결에서 만든 공간을 서로 다른 ID로 구분합니다.
function workspaceClient(id: string) {
  return {
    workspace: { create: jest.fn().mockResolvedValue({ id }) },
    workspaceMember: {
      create: jest.fn().mockResolvedValue({ id: "member-1" }),
      findFirst: jest.fn().mockResolvedValue({ id: "member-1" }),
    },
    actor: { create: jest.fn().mockResolvedValue({}) },
  };
}

// 기능 : 실제 저장소 두 개가 어떤 연결로 접근했는지 DB 없이 관찰합니다.
function setup() {
  const transaction = {
    ...workspaceClient("from-transaction"),
    $executeRaw: jest.fn().mockResolvedValue(0),
  };
  const pool = {
    ...workspaceClient("from-pool"),
    // 기능 : 일반 관리자가 넘긴 콜백에만 전용 연결을 제공합니다.
    $transaction: jest.fn(async (work: (client: typeof transaction) => Promise<unknown>) =>
      work(transaction)
    ),
  };
  const prisma = pool as unknown as PrismaService;
  return {
    pool, transaction,
    manager: new PrismaTransactionManager(prisma),
    commands: new PrismaWorkspaceCommandRepository(prisma),
    snapshots: new PrismaWorkspaceSnapshotQueryRepository(),
  };
}

describe("기존 Workspace 저장소의 트랜잭션 경계", () => {
  it("생성과 소속 확인에 같은 연결을 쓰고 호출자가 정한 제한 시간을 전달한다", async () => {
    const { manager, commands, snapshots, transaction, pool } = setup();
    const result = await manager.runInTransaction(async (context) => {
      // 1. Owner와 Actor까지 생성한 문맥을 그대로 소속 조회에 전달한다.
      const { workspaceId } = await commands.createWorkspaceWithOwner({
        ...input, transactionContext: context,
      });
      return snapshots.hasMembership(input.ownerUserId, workspaceId, context);
    }, { timeoutMs: 1234 });

    // 2. 조회 결과가 같아도 기본 연결에서 읽거나 새 트랜잭션을 열면 실패한다.
    expect(result).toBe(true);
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
    expect(pool.$transaction).toHaveBeenCalledWith(expect.any(Function), { timeout: 1234 });
    expect(transaction.workspace.create).toHaveBeenCalledTimes(1);
    expect(transaction.workspaceMember.create).toHaveBeenCalledTimes(1);
    expect(transaction.actor.create).toHaveBeenCalledTimes(1);
    expect(transaction.workspaceMember.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: input.ownerUserId, workspaceId: "from-transaction" },
    }));
    expect(pool.workspace.create).not.toHaveBeenCalled();
    expect(pool.workspaceMember.findFirst).not.toHaveBeenCalled();
  });

  it("일반 생성은 문맥을 생략하거나 null로 넘기면 기본 연결을 사용한다", async () => {
    const { commands, pool, transaction } = setup();
    await expect(commands.createWorkspaceWithOwner(input)).resolves.toEqual({ workspaceId: "from-pool" });
    await expect(commands.createWorkspaceWithOwner({ ...input, transactionContext: null }))
      .resolves.toEqual({ workspaceId: "from-pool" });
    expect(pool.$transaction).not.toHaveBeenCalled();
    expect(transaction.workspace.create).not.toHaveBeenCalled();
  });

  it("지원하지 않는 문맥은 기본 연결로 대체하지 않는다", async () => {
    const { commands, pool } = setup();
    await expect(commands.createWorkspaceWithOwner({
      ...input, transactionContext: { transactionId: Symbol("foreign") },
    })).rejects.toThrow("Unsupported transaction context");
    expect(pool.workspace.create).not.toHaveBeenCalled();
  });

  it("보호 조회 안에서 기존 공간 저장소의 기본 연결을 막고 종료 후 일반 호출을 복원한다", async () => {
    const { manager, commands, transaction, pool } = setup();
    const scope = { subject: Symbol("principal"), purpose: "workspace", phase: "snapshot" } as const;
    jest.useFakeTimers();
    try {
      // 1. 기존 저장소가 문맥 없이 쓰기를 요청해도 어느 연결에도 저장할 수 없다.
      await expect(manager.runProtectedRead(scope, manager.startBudget(100), () =>
        commands.createWorkspaceWithOwner(input)
      )).rejects.toThrow("Protected read requires its own context");
      expect(pool.workspace.create).not.toHaveBeenCalled();
      expect(transaction.workspace.create).not.toHaveBeenCalled();

      // 2. 거절된 보호 단계의 상태가 바깥의 정상 호출에 남지 않는다.
      await expect(commands.createWorkspaceWithOwner(input)).resolves.toEqual({ workspaceId: "from-pool" });
      expect(pool.workspace.create).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([false, 0, ""])("생략과 다른 잘못된 문맥 %p로 기본 연결에서 저장하지 않는다", async value => {
    const { commands, pool } = setup();
    await expect(commands.createWorkspaceWithOwner({
      ...input, transactionContext: value as unknown as TransactionContext,
    })).rejects.toThrow("Unsupported transaction context");
    expect(pool.workspace.create).not.toHaveBeenCalled();
  });

  it("저장 도중 발생한 콜백 예외를 그대로 전파하고 재시도하지 않는다", async () => {
    const { commands, manager, transaction, pool } = setup();
    const failure = new Error("actor failed");
    transaction.actor.create.mockRejectedValueOnce(failure);
    await expect(manager.runInTransaction(async (context) => {
      // 1. 마지막 저장 실패도 바깥 트랜잭션이 감지해야 한다.
      return commands.createWorkspaceWithOwner({ ...input, transactionContext: context });
    })).rejects.toBe(failure);
    expect(pool.$transaction).toHaveBeenCalledTimes(1);
    expect(pool.$transaction).toHaveBeenCalledWith(expect.any(Function), undefined);
  });
});
