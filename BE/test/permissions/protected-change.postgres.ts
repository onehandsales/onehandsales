import { Prisma } from "@prisma/client";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaProtectedChange } from "@/shared/infrastructure/prisma/prisma-protected-change";
import { PrismaTransactionManager } from "@/shared/infrastructure/prisma/prisma-transaction-manager";
import { queryProtectedRead } from "@/shared/infrastructure/prisma/prisma-protected-read";
import { isolatedPostgres } from "./isolated-postgres";

jest.setTimeout(60000);

let db: Awaited<ReturnType<typeof isolatedPostgres>>;
const scope = { phase: "change", subject: Symbol("operator"), purpose: "probe" } as const;

beforeAll(async () => { db = await isolatedPostgres(); });
afterAll(async () => { await db?.close(); });

// 기능 : 변경 포트에는 판본과 시험 자격만 전달하고 접속 역할은 독립 풀로 지정합니다.
function apply(id: bigint, revision = 0n, client = db.writer, timeout = 10000) {
  const manager = new PrismaTransactionManager(client);
  const runner = new PrismaProtectedChange<bigint, bigint>(client, {
    name: "apply_probe", purpose: scope.purpose,
    // 기능 : 외부 입력이 SQL을 지정할 수 없도록 자격과 판본만 바인딩합니다.
    bind: (_context, value) => [value, revision],
  });
  return runner.runChange(scope, manager.startBudget(timeout), id);
}

// 기능 : 각 경우의 자격을 별도로 준비하고 기한은 DB 시계로 계산합니다.
async function seed(id: bigint, seconds = 300, parent = 1n) {
  await db.admin.$executeRaw`
    INSERT INTO protected_data.permit (id, expires_at, parent_id)
    VALUES (${id}, clock_timestamp() + ${seconds} * interval '1 second', ${parent})`;
}

// 기능 : 독립 연결에서 원본·자격·결과가 함께 확정되거나 모두 되돌아갔는지 읽습니다.
async function state(id: bigint) {
  const [row] = await db.admin.$queryRaw<{ revision: bigint; consumed: boolean; effect: bigint | null }[]>`
    SELECT p.revision, p.consumed, e.revision AS effect
    FROM protected_data.permit p LEFT JOIN protected_data.effect e ON p.id = e.permit_id
    WHERE p.id = ${id}`;
  return row;
}

const untouched = { revision: 0n, consumed: false, effect: null };
const applied = { revision: 1n, consumed: true, effect: 1n };

it("실제 실행자로 자기 판 증가와 일회 소모를 함께 확정하고 재사용을 거절한다", async () => {
  await seed(1n);
  await expect(apply(1n)).resolves.toBe(1n);
  expect(await state(1n)).toEqual(applied);
  await expect(apply(1n, 1n)).rejects.toMatchObject({ meta: { code: "P7001" } });
  expect(await state(1n)).toEqual(applied);
});

it("로그인 계정과 소유자를 분리하고 역할 상속·공개 실행·신뢰 스키마 쓰기를 차단한다", async () => {
  const roles = await db.admin.$queryRaw`
    SELECT rolname::text AS name, rolcanlogin AS login, rolsuper OR rolinherit OR rolcreatedb
      OR rolcreaterole OR rolreplication OR rolbypassrls
      OR EXISTS (SELECT FROM pg_auth_members WHERE member = r.oid) AS elevated
    FROM pg_roles r WHERE starts_with(rolname, 'oh_') ORDER BY rolname`;
  expect(roles).toEqual(["oh_change_owner", "oh_cleaner", "oh_cleanup_owner", "oh_ddl", "oh_writer"]
    .map(name => ({ name, login: ["oh_writer", "oh_cleaner"].includes(name), elevated: false })));

  const functions = await db.admin.$queryRaw`
    SELECT p.proname::text AS name, pg_get_userbyid(p.proowner)::text AS owner, p.prosecdef AS definer,
      p.provolatile::text AS volatility, p.proconfig AS config,
      EXISTS (SELECT FROM aclexplode(coalesce(p.proacl, acldefault('f',p.proowner)))
              WHERE grantee = 0 AND privilege_type = 'EXECUTE') AS public,
      has_function_privilege('oh_writer', p.oid, 'EXECUTE') AS writer,
      has_function_privilege('oh_cleaner', p.oid, 'EXECUTE') AS cleaner,
      has_function_privilege('oh_change_owner', p.oid, 'EXECUTE') AS change_owner,
      has_function_privilege('oh_cleanup_owner', p.oid, 'EXECUTE') AS cleanup_owner
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname IN ('protected_api', 'protected_internal') ORDER BY p.proname`;
  expect(functions).toEqual(["apply_probe", "check_final", "consume", "login_allowed", "purge_probe"].map(name => ({
    name, owner: name === "login_allowed" ? "oh_ddl" : name === "purge_probe" ? "oh_cleanup_owner" : "oh_change_owner",
    definer: name.endsWith("_probe"), volatility: "v", public: false,
    config: [`search_path=pg_catalog, ${name === "purge_probe" ? "protected_api" : "protected_internal"}, pg_temp`],
    writer: name === "apply_probe", cleaner: name === "purge_probe",
    change_owner: name !== "purge_probe", cleanup_owner: ["login_allowed", "purge_probe"].includes(name),
  })));
  await expect(db.admin.$queryRaw`
    SELECT nspname::text FROM pg_namespace
    WHERE nspname IN ('public', 'protected_api', 'protected_internal', 'protected_data')
    AND (pg_get_userbyid(nspowner) IN ('oh_writer','oh_cleaner')
      OR has_schema_privilege('oh_writer', oid, 'CREATE') OR has_schema_privilege('oh_cleaner', oid, 'CREATE')
      OR has_schema_privilege('oh_change_owner', oid, 'CREATE')
      OR has_schema_privilege('oh_cleanup_owner', oid, 'CREATE'))`).resolves.toEqual([]);
});

it.each(["writer", "cleaner"] as const)("%s 실제 세션에서 원표·내부 함수·권한 변경을 거절한다", async role => {
  const client = db[role];
  await expect(client.$queryRaw`SELECT session_user::text AS login, current_user::text AS actual`)
    .resolves.toEqual([{ login: "oh_" + role, actual: "oh_" + role }]);
  // 1. 실제 로그인에서 고정한 금지 문장만 실행한다. 값이나 개수를 비교하기 전에 권한 오류여야 한다.
  const forbidden = [
    Prisma.sql`SELECT * FROM protected_data.permit`,
    Prisma.sql`SELECT * FROM protected_data.permit FOR UPDATE`,
    Prisma.sql`INSERT INTO protected_data.parent VALUES (99)`,
    Prisma.sql`UPDATE protected_data.permit SET revision = 5 WHERE false`,
    Prisma.sql`DELETE FROM protected_data.effect WHERE false`,
    Prisma.sql`TRUNCATE protected_data.effect`,
    Prisma.sql`ALTER TABLE protected_data.effect DISABLE TRIGGER ALL`,
    Prisma.sql`SET session_replication_role = replica`,
    Prisma.sql`CREATE TABLE public.forbidden(id int)`,
    Prisma.sql`CREATE TABLE protected_api.forbidden(id int)`,
    Prisma.sql`CREATE TEMP TABLE permit(id int)`,
    Prisma.sql`SET ROLE oh_ddl`,
    Prisma.sql`SET ROLE oh_change_owner`,
    Prisma.sql`SET ROLE oh_cleanup_owner`,
    Prisma.sql`SELECT protected_internal.login_allowed('oh_writer', 'protected_api.apply_probe(bigint,bigint)')`,
    Prisma.sql`SELECT protected_internal.consume(1,0,1)`,
    Prisma.sql`SELECT protected_internal.check_final(1,0,1)`,
    role === "writer" ? Prisma.sql`SELECT protected_api.purge_probe(1)`
      : Prisma.sql`SELECT protected_api.apply_probe(1,0)`,
  ];
  for (const sql of forbidden) {
    await expect(client.$executeRaw(sql)).rejects.toMatchObject({ meta: { code: "42501" } });
  }
});

it("정리자는 만료·비활성 시험 자료만 정리하고 참조된 자격은 보존한다", async () => {
  await seed(2n, -1);
  await seed(3n);
  await apply(3n);
  await db.admin.$executeRaw`UPDATE protected_data.permit SET active = false,
    expires_at = clock_timestamp() - interval '1 minute' WHERE id = 3`;
  await expect(db.cleaner.$queryRaw`SELECT protected_api.purge_probe(2) AS removed`)
    .resolves.toEqual([{ removed: false }]);
  await db.admin.$executeRaw`UPDATE protected_data.permit SET active = false WHERE id = 2`;
  await expect(db.cleaner.$queryRaw`SELECT protected_api.purge_probe(2) AS removed`)
    .resolves.toEqual([{ removed: true }]);
  await expect(db.cleaner.$queryRaw`SELECT protected_api.purge_probe(3)`)
    .rejects.toMatchObject({ meta: { code: "23503" } });
  expect(await state(2n)).toBeUndefined();
  expect(await state(3n)).toEqual(applied);
});

it("관리자·정리자로 잘못 연결한 변경 실행기는 함수에 진입하기 전에 중단한다", async () => {
  await seed(4n);
  for (const client of [db.admin, db.cleaner]) {
    await expect(apply(4n, 0n, client)).rejects.toThrow("Invalid change role");
  }
  expect(await state(4n)).toEqual(untouched);
});

it("잘못된 주체·낡은 판·미존재 부모를 각각 거절하고 소모와 결과를 모두 되돌린다", async () => {
  await seed(5n, 300, 999n);
  await seed(6n);
  await db.admin.$executeRaw`UPDATE protected_data.permit SET principal = 'oh_cleaner' WHERE id = 6`;
  await expect(apply(6n)).rejects.toMatchObject({ meta: { code: "P7001" } });
  await expect(apply(5n, 1n)).rejects.toMatchObject({ meta: { code: "P7001" } });
  await expect(apply(5n)).rejects.toMatchObject({ meta: { code: "23503" } });
  expect(await state(5n)).toEqual(untouched);
  expect(await state(6n)).toEqual(untouched);
});

it("같은 T에서 두 자격을 순서대로 직접 실행해도 두 번째 결과 충돌로 전체 취소된다", async () => {
  await seed(7n);
  await seed(8n);
  await expect(db.writer.$transaction(async tx => {
    // 1. 실행기 밖에서 같은 세션의 허용 함수를 다시 호출하는 반례를 검증한다.
    await tx.$queryRaw`SELECT protected_api.apply_probe(7,0)`;
    await tx.$queryRaw`SELECT protected_api.apply_probe(8,0)`;
  })).rejects.toMatchObject({ meta: { code: "23505" } });
  expect(await state(7n)).toEqual(untouched);
  expect(await state(8n)).toEqual(untouched);
});

// 기능 : 외래 키 대기가 실제로 발생한 차단자·실행자 쌍과 DB 시계에 따른 만료를 관찰합니다.
async function waitForBlock(blocker: number, id: bigint, expired: boolean) {
  const until = performance.now() + 5000;
  do {
    const [row] = await db.admin.$queryRaw<{ pid: number }[]>`
      SELECT a.pid FROM pg_stat_activity a CROSS JOIN protected_data.permit p
      WHERE a.datname = current_database() AND a.usename = 'oh_writer' AND a.wait_event_type = 'Lock'
        AND ${blocker}::int = ANY(pg_blocking_pids(a.pid)) AND p.id = ${id}
        AND a.xact_start < p.expires_at AND (clock_timestamp() >= p.expires_at) = ${expired}`;
    if (row) return row.pid;
    await delay(15);
  } while (performance.now() < until);
  throw new Error("No matching foreign-key wait");
}

// 기능 : 별도 연결로 부모만 잠근 뒤 실행자가 지연 검사에서 멈춘 시점에 경합을 주입합니다.
async function blockedChange(
  id: bigint,
  action: (blocker: number, pid: number) => Promise<void>,
  run: () => Promise<unknown> = () => apply(id),
) {
  let outcome: Promise<unknown> | undefined;
  try {
    await db.locker.$transaction(async tx => {
      // 1. 자격 갱신과 결과 INSERT는 가능하고 부모 검증만 기다리는 상태를 만든다.
      const [parent] = await tx.$queryRaw<{ pid: number }[]>`
        SELECT pg_backend_pid() AS pid FROM protected_data.parent WHERE id = 1 FOR UPDATE`;
      if (!parent) throw new Error("Missing fixture parent");
      outcome = run().catch((error: unknown) => error);
      const pid = await waitForBlock(parent.pid, id, false);
      // 2. 독립 관찰자가 미확정 변경을 볼 수 없어야 한다.
      expect(await state(id)).toEqual(untouched);
      await action(parent.pid, pid);
    }, { timeout: 15000 });
  } finally {
    // 3. 차단 연결의 확정 또는 rollback 후 실행자까지 정리한다.
    await outcome;
  }
  return outcome;
}

it("지연 FK 대기를 만료 전 풀면 자기 변경이 정상 확정된다", async () => {
  await seed(9n);
  const result = await blockedChange(9n, async () => {});
  expect(result).toBe(1n);
  expect(await state(9n)).toEqual(applied);
});

it("지연 FK 대기 중 만료되면 새 SQL에서 실패하고 판·소모·결과를 전부 되돌린다", async () => {
  await seed(10n, 2);
  const result = await blockedChange(10n, async (blocker, pid) => {
    expect(await waitForBlock(blocker, 10n, true)).toBe(pid);
  });
  expect(result).toMatchObject({ meta: { code: "P7002" } });
  expect(await state(10n)).toEqual(untouched);
});

it("실행자 연결이 대기 중 끊어지면 성공으로 처리하지 않고 새 연결을 회수한다", async () => {
  await seed(11n);
  let prior: number | undefined;
  const result = await blockedChange(11n, async (_, pid) => {
    prior = pid;
    await expect(db.admin.$queryRaw`
      SELECT pg_terminate_backend(pid, 3000) AS stopped FROM pg_stat_activity
      WHERE pid = ${pid} AND usename = 'oh_writer' AND datname = current_database()`)
      .resolves.toEqual([{ stopped: true }]);
  });
  expect(result).toBeInstanceOf(Error);
  expect(await state(11n)).toEqual(untouched);
  const [fresh] = await db.writer.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
  expect(fresh?.pid).toBeDefined();
  expect(fresh?.pid).not.toBe(prior);
});

it("요청 예산 만료 시 SQL 또는 트랜잭션의 기한 오류로 중단하고 연결을 반납한다", async () => {
  await seed(12n);
  const result = await blockedChange(12n, async () => { await delay(1300); },
    () => apply(12n, 0n, db.writer, 800));
  // Prisma가 만료를 먼저 감지하면 DB 취소 코드 대신 트랜잭션 만료를 돌려준다.
  if (result instanceof Prisma.PrismaClientKnownRequestError && result.code === "P2028") {
    expect(result.meta?.error).toMatch(/expired transaction|transaction timeout/i);
  } else {
    expect(result).toMatchObject({ code: "P2010", meta: { code: "57014" } });
  }
  expect(await state(12n)).toEqual(untouched);
  await expect(db.writer.$queryRaw`SELECT 1 AS ready`).resolves.toEqual([{ ready: 1 }]);
});

it("기존 RR 반납 후 한 연결 풀에서 별도 변경 RC가 같은 요청 예산으로 동작한다", async () => {
  await seed(13n);
  const manager = new PrismaTransactionManager(db.writer);
  const budget = manager.startBudget(10000);
  const runner = new PrismaProtectedChange<bigint, bigint>(db.writer, {
    name: "apply_probe", purpose: scope.purpose,
    // 기능 : 저장할 자격의 최초 판을 전달합니다.
    bind: (_, id) => [id, 0n],
  });
  await manager.runProtectedRead({ ...scope, phase: "snapshot" }, budget, async () => {
    // 1. 반납 전 중첩 호출은 추가 연결 대기에 들어가지 않는다.
    await expect(runner.runChange(scope, budget, 13n)).rejects.toThrow("Overlapping transaction");
  });
  await expect(runner.runChange({ ...scope, subject: Symbol("operator") }, budget, 13n))
    .rejects.toThrow("Protected change subject changed");
  expect(await state(13n)).toEqual(untouched);
  await expect(runner.runChange(scope, budget, 13n)).resolves.toBe(1n);
  expect(await state(13n)).toEqual(applied);
});

it("변경 잠금 대기 중 철회가 먼저 확정되면 최신 행을 보고 실행을 중지한다", async () => {
  await seed(14n);
  let pending: Promise<unknown> | undefined;
  try {
    await db.locker.$transaction(async tx => {
      // 1. 실행자가 자격 행에서 대기하는 것을 확인한 뒤 철회를 확정한다.
      const [owner] = await tx.$queryRaw<{ pid: number }[]>`
        UPDATE protected_data.permit SET active = false WHERE id = 14 RETURNING pg_backend_pid() AS pid`;
      if (!owner) throw new Error("Missing permit");
      pending = apply(14n).catch((error: unknown) => error);
      await waitForBlock(owner.pid, 14n, false);
    }, { timeout: 10000 });
  } finally {
    await pending;
  }
  await expect(pending).resolves.toMatchObject({ meta: { code: "P7001" } });
  expect(await state(14n)).toEqual(untouched);
});

it("읽기 전용 최종 RC에서 같은 실행 계정으로 변경 함수를 부를 수 없다", async () => {
  await seed(15n);
  const manager = new PrismaTransactionManager(db.writer);
  const recheck = { ...scope, phase: "recheck" } as const;
  const attempted = manager.runProtectedRead(recheck, manager.startBudget(5000), context =>
    queryProtectedRead(context, recheck, Prisma.sql`SELECT protected_api.apply_probe(15,0)`)
  );
  await expect(attempted).rejects.toMatchObject({ meta: { code: "25006" } });
  expect(await state(15n)).toEqual(untouched);
});

it("기본 공개 실행권이 없고 테이블 소유권과 개별 열 권한도 분리된다", async () => {
  // 1. DDL 소유자의 새 함수로 생성 시 기본 권한의 실제 효과를 검사한다.
  await db.admin.$transaction(async tx => {
    // 2. 이 시험의 신규 함수에는 별도로 REVOKE하지 않는다.
    await tx.$executeRaw`SET LOCAL ROLE oh_ddl`;
    await tx.$executeRaw`CREATE FUNCTION protected_api.check_default() RETURNS integer LANGUAGE sql AS 'SELECT 1'`;
    await expect(tx.$queryRaw`SELECT has_function_privilege(
      'oh_writer', 'protected_api.check_default()', 'EXECUTE') AS allowed`)
      .resolves.toEqual([{ allowed: false }]);
    await tx.$executeRaw`DROP FUNCTION protected_api.check_default()`;
  });
  await expect(db.admin.$queryRaw`
    SELECT t.relname::text AS name FROM pg_class t
    WHERE t.relnamespace = 'protected_data'::regnamespace AND t.relkind = 'r'
      AND (pg_get_userbyid(t.relowner) <> 'oh_ddl'
        OR has_any_column_privilege('oh_writer', t.oid, 'SELECT,INSERT,UPDATE,REFERENCES')
        OR has_any_column_privilege('oh_cleaner', t.oid, 'SELECT,INSERT,UPDATE,REFERENCES')
        OR has_table_privilege('oh_writer', t.oid, 'DELETE,TRUNCATE,TRIGGER')
        OR has_table_privilege('oh_cleaner', t.oid, 'DELETE,TRUNCATE,TRIGGER'))`).resolves.toEqual([]);
  await expect(db.admin.$queryRaw`
    SELECT has_column_privilege('oh_change_owner','protected_data.permit','revision','UPDATE') AS revise,
      has_column_privilege('oh_change_owner','protected_data.permit','active','UPDATE') AS reactivate,
      has_table_privilege('oh_change_owner','protected_data.permit','DELETE') AS erase,
      has_table_privilege('oh_cleanup_owner','protected_data.permit','DELETE') AS cleanup,
      has_any_column_privilege('oh_cleanup_owner','protected_data.permit','UPDATE') AS overwrite`)
    .resolves.toEqual([{ revise: true, reactivate: false, erase: false, cleanup: true, overwrite: false }]);
});

it("PostgreSQL의 문장 제한이 먼저 끝나면 실제 57014와 rollback을 확인한다", async () => {
  await seed(16n);
  const result = await blockedChange(16n, async () => { await delay(1300); }, () =>
    db.writer.$transaction(async tx => {
      // 1. 실행기의 전체 기한과 분리하여 서버가 먼저 문장을 취소하게 한다.
      await tx.$executeRaw`SET LOCAL statement_timeout = '800ms'`;
      return tx.$queryRaw`SELECT protected_api.apply_probe(16,0)`;
    }, { isolationLevel: "ReadCommitted", timeout: 10000 })
  );
  expect(result).toMatchObject({ code: "P2010", meta: { code: "57014" } });
  expect(await state(16n)).toEqual(untouched);
  await expect(db.writer.$queryRaw`SELECT 1 AS ready`).resolves.toEqual([{ ready: 1 }]);
});

it("잘못된 역할 멤버십을 발견하면 변경을 거절하고 회수한 뒤에만 재개한다", async () => {
  await seed(17n);
  // 1. 시험 DB 안에서만 실행자에게 정리 역할로 바꿀 수 있는 경로를 만든다.
  await db.admin.$executeRaw`GRANT oh_cleaner TO oh_writer`;
  try {
    await expect(apply(17n)).rejects.toThrow("Invalid change role");
    expect(await state(17n)).toEqual(untouched);
  } finally {
    await db.admin.$executeRaw`REVOKE oh_cleaner FROM oh_writer`;
  }
  await expect(apply(17n)).resolves.toBe(1n);
  expect(await state(17n)).toEqual(applied);
});

it("실행자 풀의 한 연결이 점유되면 획득 기한에 중단하고 반납 후 지연 실행하지 않는다", async () => {
  await seed(18n);
  await db.writer.$transaction(async tx => {
    // 1. 다른 요청이 실행자의 유일한 연결을 반납하지 않은 상태로 획득 기한을 넘긴다.
    await tx.$queryRaw`SELECT 1`;
    await expect(apply(18n, 0n, db.writer, 300)).rejects.toMatchObject({ code: "P2028" });
  });
  // 2. 새 조회가 연결을 다시 획득해도 앞선 변경은 시작되지 않는다.
  await expect(db.writer.$queryRaw`SELECT 1 AS ready`).resolves.toEqual([{ ready: 1 }]);
  expect(await state(18n)).toEqual(untouched);
});

it("로그인이 닫힌 실행자의 기존 풀도 다음 변경을 시작할 수 없다", async () => {
  await seed(19n);
  // 1. 실제 로그인 연결을 미리 연 뒤 신규 로그인만 닫아 기존 연결의 판정을 확인한다.
  await db.writer.$queryRaw`SELECT 1`;
  await db.admin.$executeRaw`ALTER ROLE oh_writer NOLOGIN`;
  try {
    await expect(apply(19n)).rejects.toThrow("Invalid change role");
    expect(await state(19n)).toEqual(untouched);
  } finally {
    await db.admin.$executeRaw`ALTER ROLE oh_writer LOGIN`;
  }
});

it("관리자 연결의 세션 권한만 실행자로 바꿔도 전용 풀로 인정하지 않는다", async () => {
  await seed(20n);
  // 1. 현재 세션 명칭과 인증 당시의 실제 연결 주체가 달라지는 경우를 만든다.
  await db.locker.$executeRaw`SET SESSION AUTHORIZATION oh_writer`;
  try {
    await expect(apply(20n, 0n, db.locker)).rejects.toThrow("Invalid change role");
    expect(await state(20n)).toEqual(untouched);
  } finally {
    await db.locker.$executeRaw`RESET SESSION AUTHORIZATION`;
  }
});

it("비활성화된 정리자의 기존 연결에서도 삭제를 확정하지 않는다", async () => {
  await seed(23n, -1);
  await db.admin.$executeRaw`UPDATE protected_data.permit SET active = false WHERE id = 23`;
  await db.cleaner.$queryRaw`SELECT 1`;
  await db.admin.$executeRaw`ALTER ROLE oh_cleaner NOLOGIN`;
  try {
    await expect(db.cleaner.$queryRaw`SELECT protected_api.purge_probe(23)`)
      .rejects.toMatchObject({ meta: { code: "P7002" } });
    expect(await state(23n)).toEqual(untouched);
  } finally {
    await db.admin.$executeRaw`ALTER ROLE oh_cleaner LOGIN`;
  }
});

it.each([
  {
    id: 21n, reason: "로그인 중지",
    revoke: Prisma.sql`ALTER ROLE oh_writer NOLOGIN`,
    restore: Prisma.sql`ALTER ROLE oh_writer LOGIN`,
  },
  {
    id: 22n, reason: "다른 역할 추가",
    revoke: Prisma.sql`GRANT oh_cleaner TO oh_writer`,
    restore: Prisma.sql`REVOKE oh_cleaner FROM oh_writer`,
  },
  {
    id: 24n, reason: "진입 함수 실행권 회수",
    revoke: Prisma.sql`REVOKE EXECUTE ON FUNCTION protected_api.apply_probe(bigint,bigint) FROM oh_writer`,
    restore: Prisma.sql`GRANT EXECUTE ON FUNCTION protected_api.apply_probe(bigint,bigint) TO oh_writer`,
  },
  {
    id: 25n, reason: "스키마 사용권 회수",
    revoke: Prisma.sql`REVOKE USAGE ON SCHEMA protected_api FROM oh_writer`,
    restore: Prisma.sql`GRANT USAGE ON SCHEMA protected_api TO oh_writer`,
  },
  {
    id: 26n, reason: "DB 접속권 회수",
    revoke: Prisma.sql`DO $guard$ BEGIN
      EXECUTE format('REVOKE CONNECT ON DATABASE %I FROM oh_writer', current_database());
    END $guard$`,
    restore: Prisma.sql`DO $guard$ BEGIN
      EXECUTE format('GRANT CONNECT ON DATABASE %I TO oh_writer', current_database());
    END $guard$`,
  },
])("지연 FK 대기 중 $reason 이후 최종 검사에서 소모와 결과를 취소한다", async ({ id, revoke, restore }) => {
  await seed(id);
  try {
    const result = await blockedChange(id, async () => {
      // 1. 최초 검사를 통과하고 FK가 대기한 뒤 독립 연결에서 권한 변경을 확정한다.
      await db.admin.$executeRaw(revoke);
    });
    // 2. 새 SQL에서 최초 판정과 달라진 권한을 거절해야 한다.
    expect(result).toMatchObject({ meta: { code: "P7002" } });
    expect(await state(id)).toEqual(untouched);
  } finally {
    await db.admin.$executeRaw(restore);
  }
});
