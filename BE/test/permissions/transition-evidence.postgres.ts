import { setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { PrismaProtectedChange } from "@/shared/infrastructure/prisma/prisma-protected-change";
import { PrismaTransactionManager } from "@/shared/infrastructure/prisma/prisma-transaction-manager";
import { isolatedPostgres } from "./isolated-postgres";

jest.setTimeout(60000);

let db: Awaited<ReturnType<typeof isolatedPostgres>>;
let initialCount: number;
let backupSample: Awaited<ReturnType<typeof seed>>;
let retainedKey: string;
let restore: ReturnType<typeof db.backup>;

beforeAll(async () => {
  // 1. 다른 사례의 효과와 손상 주입보다 앞선 이행 직후 상태와 복원 기준을 각각 고정한다.
  db = await isolatedPostgres("evidence");
  initialCount = await db.admin.transitionEvidence.count();
  retainedKey = (await seed()).key;
  await apply(retainedKey);
  backupSample = await seed();
  restore = db.backup();
  // 2. 보존 기한 안에 바로 확정해 시험 순서에 따라 원 명령의 실행 시점이 달라지지 않게 한다.
  await apply(backupSample.key);
});
afterAll(async () => { await db?.close(); });

it("과거 성공을 소급하여 만들지 않는다", () => {
  expect(initialCount).toBe(0);
});

const scope = { phase: "change", subject: Symbol("owner"), purpose: "evidence" } as const;

// 기능 : 업무 승인 입력은 시험 관리자가 준비한다. 실행자는 해당 키만 제출한다.
async function seed(count = 3, dedicated = false, revision = 7n, sample?: { key: string; ids: string[] }) {
  const account = await db.admin.user.create({ data: {} });
  const space = await db.admin.workspace.create({ data: { name: "시험", kind: "ORGANIZATION" } });
  const member = await db.admin.workspaceMember.create({
    data: { workspaceId: space.id, userId: account.id, role: "OWNER" },
  });
  const actor = await db.admin.actor.create({
    data: { workspaceId: space.id, workspaceMemberId: member.id, type: "WORKSPACE_MEMBER" },
  });
  const key = sample?.key ?? randomUUID();
  const ids = sample?.ids ?? Array.from({ length: count }, () => randomUUID());
  await db.admin.$executeRaw`
    INSERT INTO protected_data.sample_item (id,space,revision)
    SELECT id,${space.id}::uuid,${revision} FROM unnest(${ids}::uuid[]) AS id`;
  await db.admin.$executeRaw`
    INSERT INTO protected_data.sample_command (id,space,member,actor,account,targets,versions,dedicated,expires_at)
    VALUES (${key}::uuid,${space.id}::uuid,${member.id}::uuid,${actor.id}::uuid,${account.id}::uuid,
      ${ids}::uuid[],array_fill(${revision}::bigint,ARRAY[${count}::int]),${dedicated},clock_timestamp() + interval '2 minutes')`;
  return { key, ids, space: space.id, account: account.id, member: member.id, actor: actor.id };
}

// 기능 : 기존 보호 변경 경계를 통해 DB가 확인한 원 명령의 대상 수만 받는다.
function apply(key: string, client = db.writer, timeout = 10000) {
  const manager = new PrismaTransactionManager(client);
  const runner = new PrismaProtectedChange<string, bigint>(client, {
    name: "apply_sample", purpose: scope.purpose,
    // 기능 : 발급된 키 하나만 바인딩하며 행이나 SQL 조각을 받지 않는다.
    bind: (_context, value) => [value],
  });
  return runner.runChange(scope, manager.startBudget(timeout), key);
}

// 기능 : 원천 키를 실제 UUID 네트워크 순서로 변환해 관리자 연결로만 독립 대조한다.
function evidence(key: string) {
  return db.admin.transitionEvidence.findMany({
    where: { domain: "SAMPLE", sourceKey: Buffer.from(key.replaceAll("-", ""), "hex") },
    orderBy: [{ evidenceKind: "asc" }, { position: "asc" }],
  });
}

it("대상 3건 판 7→8과 업무 머리·대상·보안 머리 총 5행을 한 번 확정한다", async () => {
  // 입력 순서는 PK 정렬과 다르게 고정한다. 명령 키와 원본은 모두 합성 UUID다.
  const prefix = "00000000-0000-4000-8000-0000000000";
  const s = await seed(3, false, 7n, { key: prefix + "10", ids: ["03", "01", "02"].map(n => prefix + n) });
  await expect(apply(s.key)).resolves.toBe(3n);
  const rows = await evidence(s.key);
  expect(rows.map(r => [r.evidenceKind, r.position, r.size, r.subjectId, r.beforeVersion, r.afterVersion]))
    .toEqual([["BUSINESS", 0, 3, s.key, null, null],
      ...s.ids.map((id, i) => ["BUSINESS", i + 1, 3, id, 7n, 8n]),
      ["SECURITY", 0, 0, s.key, null, null]]);
  for (const row of rows) {
    expect(row).toMatchObject({ workspaceId: s.space, userId: s.account, actorId: s.actor, membershipId: s.member,
      roleAtEvent: "OWNER", phase: "APPLIED", step: 0n, occurredAt: rows[0]?.occurredAt });
  }
});

// 기능 : 보호 함수 외부의 별도 연결에서 실제 판본과 명령·이력의 공동 취소를 확인한다.
async function expectUnchanged(s: Awaited<ReturnType<typeof seed>>) {
  const rows = await db.admin.$queryRaw`
    SELECT id,revision,command_id,pos FROM protected_data.sample_item WHERE space = ${s.space}::uuid ORDER BY id`;
  expect(rows).toEqual([...s.ids].sort().map(id => ({ id, revision: 7n, command_id: null, pos: null })));
  expect(await db.admin.$queryRaw`SELECT command_id FROM protected_data.sample_event
    WHERE command_id=${s.key}::uuid`).toEqual([]);
  expect(await db.admin.$queryRaw`SELECT applied_at,gate FROM protected_data.sample_command
    WHERE id = ${s.key}::uuid`).toEqual([{ applied_at: null, gate: null }]);
  expect(await evidence(s.key)).toEqual([]);
}

// 기능 : 재실행과 분리된 현재 권한 확인을 통과해야 보존한 원 결과를 확인할 수 있다.
function result(key: string) {
  return db.writer.$queryRaw`SELECT protected_api.sample_result(${key}) AS n`;
}

// 기능 : 실행자와 별도인 정리 계정의 승인된 진입 함수만 호출한다.
function purge(key: string) {
  return db.cleaner.$queryRaw`SELECT protected_api.purge_sample(${key}) AS n`;
}

it("대상 없는 전이도 업무·보안 머리가 필요하고 충분한 전용 사건이 있으면 업무 쪽만 생략한다", async () => {
  for (const dedicated of [false, true]) {
    const { key } = await seed(0, dedicated);
    await expect(apply(key)).resolves.toBe(0n);
    expect((await evidence(key)).map(r => r.evidenceKind)).toEqual(dedicated ? ["SECURITY"] : ["BUSINESS", "SECURITY"]);
    await expect(result(key)).resolves.toEqual([{ n: 0n }]);
    expect(await db.admin.$queryRaw`SELECT command_id FROM protected_data.sample_event
      WHERE command_id=${key}::uuid`).toEqual(dedicated ? [{ command_id: key }] : []);
  }
});

it("실제 소유자·열 설명·부모 참조·부분 색인과 기본 공개 권한을 검산한다", async () => {
  const catalog = await db.admin.$queryRaw`
    SELECT pg_get_userbyid(t.relowner)::text AS owner, obj_description(t.oid,'pg_class') AS description,
      (SELECT count(*) FROM pg_attribute WHERE attrelid=t.oid AND attnum>0 AND NOT attisdropped
        AND NOT atthasdef AND col_description(t.oid,attnum) ~ '[가-힣]') AS cols,
      (SELECT count(*) FROM pg_constraint WHERE conrelid=t.oid AND contype='f'
        AND confdeltype='r' AND confupdtype='r' AND convalidated) AS parents,
      (SELECT count(*) FROM pg_constraint WHERE conrelid=t.oid AND contype='c' AND convalidated) AS checks,
      (SELECT cardinality(conkey) FROM pg_constraint WHERE conrelid=t.oid AND contype='p') AS keys,
      (SELECT count(*) FROM pg_index WHERE indrelid=t.oid AND indpred IS NOT NULL) AS partial,
      (SELECT count(*) FROM pg_index WHERE indrelid=t.oid AND indpred IS NOT NULL AND indisunique) AS distincts,
      EXISTS(SELECT FROM aclexplode(t.relacl) WHERE grantee=0) AS exposed,
      EXISTS(SELECT FROM pg_roles WHERE rolname IN ('oh_writer','oh_cleaner')
        AND has_table_privilege(oid,t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) AS inherited
    FROM pg_class t WHERE t.oid='public."TransitionEvidence"'::regclass`;
  expect(catalog).toEqual([{ owner: "oh_ddl", description: expect.stringMatching(/전이/), cols: 32n, parents: 4n,
    checks: 8n, keys: 6, partial: 2n, distincts: 1n, exposed: false, inherited: false }]);
  const functions = await db.admin.$queryRaw`
    SELECT proname::text AS name,pg_get_userbyid(proowner)::text AS owner,prosecdef AS definer,
      has_function_privilege('oh_writer',oid,'EXECUTE') AS writer,
      has_function_privilege('oh_cleaner',oid,'EXECUTE') AS cleaner,
      EXISTS (SELECT FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) WHERE grantee=0) AS exposed
    FROM pg_proc WHERE proname IN ('apply_sample','purge_sample','sample_result','assert_transition_evidence',
      'check_transition_group','protect_transition_evidence')
      AND proconfig @> ARRAY['search_path=pg_catalog, pg_temp'] ORDER BY proname`;
  expect(functions).toEqual([
    ["apply_sample", "oh_change_owner", true, true, false],
    ["assert_transition_evidence", "oh_ddl", false, false, false],
    ["check_transition_group", "oh_ddl", false, false, false],
    ["protect_transition_evidence", "oh_ddl", false, false, false],
    ["purge_sample", "oh_cleanup_owner", true, false, true],
    ["sample_result", "oh_change_owner", true, true, false],
  ].map(([name, owner, definer, writer, cleaner]) => ({ name, owner, definer, writer, cleaner, exposed: false })));
});

it.each(["writer", "cleaner"] as const)("%s 실제 로그인은 원표·증거 직접 접근과 내부 실행이 모두 차단된다", async who => {
  const conn = db[who];
  const denied = { meta: { code: "42501" } };
  await expect(conn.$queryRaw`SELECT * FROM public."TransitionEvidence"`).rejects.toMatchObject(denied);
  await expect(conn.$executeRaw`INSERT INTO public."TransitionEvidence" DEFAULT VALUES`).rejects.toMatchObject(denied);
  await expect(conn.$executeRaw`UPDATE public."TransitionEvidence" SET size=0`).rejects.toMatchObject(denied);
  await expect(conn.$executeRaw`DELETE FROM public."TransitionEvidence"`).rejects.toMatchObject(denied);
  await expect(conn.$executeRaw`TRUNCATE public."TransitionEvidence"`).rejects.toMatchObject(denied);
  await expect(conn.$executeRaw`UPDATE protected_data.sample_command SET gate=1`).rejects.toMatchObject(denied);
  await expect(conn.$executeRaw`SELECT protected_internal.check_sample(gen_random_uuid())`).rejects.toMatchObject(denied);
  await expect(conn.$executeRaw`SELECT public.assert_transition_evidence(NULL,NULL)`).rejects.toMatchObject(denied);
  if (who === "writer") {
    await expect(conn.$queryRaw`SELECT protected_api.purge_sample('')`).rejects.toMatchObject(denied);
  } else {
    await expect(conn.$queryRaw`SELECT protected_api.apply_sample('')`).rejects.toMatchObject(denied);
  }
});

it.each([
  ["no_change", "P7044"], ["changed_id", "P7044"], ["missing_0", "P7041"], ["missing_1", "P7041"],
  ["missing_2", "P7041"], ["missing_3", "P7041"], ["no_business", "P7041"], ["no_security", "P7041"],
  ["swap", "P7041"], ["other_id", "P7041"], ["duplicate_id", "P7041"], ["duplicate_pos", "23505"], ["extra", "23514"],
  ["other_version", "P7041"], ["other_key", "P7041"], ["other_space", "23503"], ["other_step", "23514"],
  ["other_phase", "23514"], ["other_domain", "23514"], ["other_operation", "23514"], ["other_outcome", "23514"],
])("원본 또는 증거 RETURNING 결함 %s에서 판과 명령까지 되돌린다", async (fault, code) => {
  const s = await seed();
  await db.admin.$executeRaw`INSERT INTO protected_data.sample_fault VALUES (${s.key}::uuid,${fault})`;
  await expect(apply(s.key)).rejects.toMatchObject({ meta: { code } });
  await expectUnchanged(s);
});

it("원본과 증거 RETURNING이 모두 맞아도 추가로 저장한 효과까지 취소한다", async () => {
  const s = await seed();
  const extra = randomUUID();
  await db.admin.$executeRaw`INSERT INTO protected_data.sample_item (id,space,revision)
    VALUES (${extra}::uuid,${s.space}::uuid,7)`;
  await db.admin.$executeRaw`INSERT INTO protected_data.sample_fault VALUES (${s.key}::uuid,'extra_write')`;
  await expect(apply(s.key)).rejects.toMatchObject({ meta: { code: "P7044" } });
  await expectUnchanged({ ...s, ids: [...s.ids, extra] });
});

it("동일 명령 동시 제출과 성공 응답 유실 뒤 결과 확인은 원본과 증거를 늘리지 않는다", async () => {
  const s = await seed();
  const both = await Promise.allSettled([apply(s.key), apply(s.key, db.secondWriter)]);
  expect(both.find(r => r.status === "rejected")).toMatchObject({ reason: { meta: { code: "P7046" } } });
  expect(both.filter(r => r.status === "fulfilled")).toHaveLength(1);
  await expect(result(s.key)).resolves.toEqual([{ n: 3n }]);
  await expect(apply(s.key)).rejects.toMatchObject({ meta: { code: "P7046" } });
  expect(await evidence(s.key)).toHaveLength(5);
  expect(await db.admin.$queryRaw`SELECT id,revision FROM protected_data.sample_item
    WHERE command_id = ${s.key}::uuid ORDER BY pos`).toEqual(s.ids.map(id => ({ id, revision: 8n })));
});

it.each([["immediate", "P7045"], ["deferred", "23505"]])("같은 T의 두 번째 적용은 %s에서도 첫 변경까지 취소한다", async (mode, code) => {
  const a = await seed();
  const b = await seed();
  await expect(db.writer.$transaction(async tx => {
    expect(await tx.$queryRaw`SELECT protected_api.apply_sample(${a.key}) AS n`).toEqual([{ n: 3n }]);
    if (mode === "deferred") await tx.$executeRaw`SET CONSTRAINTS ALL DEFERRED`;
    await tx.$queryRaw`SELECT protected_api.apply_sample(${b.key})`;
  })).rejects.toMatchObject({ meta: { code } });
  await expectUnchanged(a);
  await expectUnchanged(b);
});

it("실제 백업 복원본에 확정 경계가 빠지면 과거 명령과 증거가 모두 정상처럼 보여도 실행자를 열지 않는다", async () => {
  const s = backupSample;
  const [known] = await db.admin.$queryRaw<{ at: Date }[]>`
    SELECT applied_at AS at FROM protected_data.sample_command WHERE id=${s.key}::uuid`;
  expect(known?.at).toBeInstanceOf(Date);
  const copy = restore();
  await copy.$executeRaw`SELECT protected_internal.check_sample(${retainedKey}::uuid)`;
  expect(await copy.transitionEvidence.findMany({
    orderBy: [{ evidenceKind: "asc" }, { position: "asc" }],
  })).toEqual(await evidence(retainedKey));
  expect(await copy.$queryRaw`SELECT applied_at,has_database_privilege('oh_writer',current_database(),'CONNECT') AS allowed,
      has_database_privilege('oh_cleaner',current_database(),'CONNECT') AS cleanup
    FROM protected_data.sample_command WHERE id=${s.key}::uuid`).toEqual([{ applied_at: null, allowed: false, cleanup: false }]);
  expect(await copy.transitionEvidence.count({
    where: { sourceKey: Buffer.from(s.key.replaceAll("-", ""), "hex") },
  })).toBe(0);
  // 복원본 자체의 양방향 검사는 과거 시점에서 성립한다. 외부에 보관한 확정 경계와의 차이가 재개를 막는다.
  await copy.$executeRaw`SELECT protected_internal.check_sample(${s.key}::uuid)`;
  expect(await evidence(s.key)).toHaveLength(5);
});

it("미종결·미승인·기한 전·부분 정리는 거절하고 종료 후 원본과 재실행 차단선은 남긴다", async () => {
  const s = await seed();
  await expect(purge(s.key)).rejects.toThrow("Retention required");
  await apply(s.key);
  await expect(purge(s.key)).rejects.toThrow("Retention required");
  await db.admin.$executeRaw`UPDATE protected_data.sample_command SET purge_after=clock_timestamp()+interval '1 hour'
    WHERE id=${s.key}::uuid`;
  await expect(purge(s.key)).rejects.toThrow("Retention required");
  await db.admin.$executeRaw`UPDATE protected_data.sample_command SET purge_after=clock_timestamp()
    WHERE id=${s.key}::uuid`;
  await db.admin.$executeRaw`INSERT INTO protected_data.sample_fault VALUES (${s.key}::uuid,'keep_one')`;
  await expect(purge(s.key)).rejects.toMatchObject({ meta: { code: "P7041" } });
  expect(await evidence(s.key)).toHaveLength(5);
  await db.admin.$executeRaw`DELETE FROM protected_data.sample_fault WHERE id=${s.key}::uuid`;
  await expect(purge(s.key)).resolves.toEqual([{ n: 5n }]);
  expect(await evidence(s.key)).toHaveLength(0);
  await expect(result(s.key)).rejects.toThrow("No retained result");
  await expect(apply(s.key)).rejects.toMatchObject({ meta: { code: "P7046" } });
  await expect(purge(s.key)).rejects.toThrow("Retention required");
  expect(await db.admin.$queryRaw`SELECT count(*) AS n FROM protected_data.sample_item
    WHERE command_id=${s.key}::uuid AND revision=8`).toEqual([{ n: 3n }]);
});

it("기록 후 권한 회수는 원 결과 조회를 막으며 부모 CASCADE와 소유자 수정·삭제도 이력을 지울 수 없다", async () => {
  const s = await seed();
  await apply(s.key);
  await db.admin.workspaceMember.update({ where: { id: s.member }, data: { role: "MEMBER" } });
  await expect(result(s.key)).rejects.toThrow("Member unavailable");
  await expect(db.admin.$executeRaw`DELETE FROM public."Workspace" WHERE id=${s.space}::uuid`)
    .rejects.toMatchObject({ meta: { code: "23503" } });
  await expect(db.admin.$executeRaw`UPDATE public."TransitionEvidence" SET step=1 WHERE "workspaceId"=${s.space}::uuid`)
    .rejects.toMatchObject({ meta: { code: "P7042" } });
  await expect(db.admin.$executeRaw`DELETE FROM public."TransitionEvidence" WHERE "workspaceId"=${s.space}::uuid`)
    .rejects.toMatchObject({ meta: { code: "P7042" } });
  expect(await evidence(s.key)).toHaveLength(5);
});

it.each(["actor", "account", "member", "space"])("다른 부모 %s 혼입은 실제 귀속 확인에서 거절한다", async parent => {
  const s = await seed();
  const b = await seed(0);
  await db.admin.$executeRaw`UPDATE protected_data.sample_command SET
    account=CASE WHEN ${parent}='account' THEN ${b.account}::uuid ELSE account END,
    actor=CASE WHEN ${parent}='actor' THEN ${b.actor}::uuid ELSE actor END,
    member=CASE WHEN ${parent}='member' THEN ${b.member}::uuid ELSE member END,
    space=CASE WHEN ${parent}='space' THEN ${b.space}::uuid ELSE space END WHERE id=${s.key}::uuid`;
  await expect(apply(s.key)).rejects.toThrow(/Member unavailable|Actor unavailable/);
  await expectUnchanged(s);
});

it("원본 판본 고갈은 일부 성공이나 순환 없이 거절한다", async () => {
  const s = await seed(1, false, 9223372036854775807n);
  await expect(apply(s.key)).rejects.toMatchObject({ meta: { code: "22003" } });
  expect(await evidence(s.key)).toHaveLength(0);
  expect(await db.admin.$queryRaw`SELECT revision,command_id FROM protected_data.sample_item
    WHERE space=${s.space}::uuid`).toEqual([{ revision: 9223372036854775807n, command_id: null }]);
});

it.each(["item", "replacement", "business", "security", "command", "sourceKey"])(
  "전용 격리 DB에 %s 유실을 재현해 원 결과와 정리·재실행을 모두 닫는다", async missing => {
    const s = await seed();
    await apply(s.key);
    await db.admin.$executeRaw`UPDATE protected_data.sample_command SET purge_after=clock_timestamp()
      WHERE id=${s.key}::uuid`;
    // 이 T에서만 불완전 복구를 모사한다. 이후 원래의 제약과 로그인으로 복구 경로를 시험한다.
    await db.admin.$transaction(async tx => {
      await tx.$executeRaw`SET LOCAL session_replication_role = replica`;
      switch (missing) {
        case "item":
          await tx.$executeRaw`DELETE FROM protected_data.sample_item WHERE id=${s.ids[1]}::uuid`;
          break;
        case "replacement":
          await tx.$executeRaw`UPDATE protected_data.sample_item SET id=gen_random_uuid() WHERE id=${s.ids[1]}::uuid`;
          break;
        case "command":
          await tx.$executeRaw`DELETE FROM protected_data.sample_command WHERE id=${s.key}::uuid`;
          break;
        case "sourceKey":
          await tx.$executeRaw`UPDATE public."TransitionEvidence" SET "sourceKey"=uuid_send(gen_random_uuid())
            WHERE "workspaceId"=${s.space}::uuid AND "position"=2`;
          break;
        default:
          await tx.$executeRaw`DELETE FROM public."TransitionEvidence" WHERE "workspaceId"=${s.space}::uuid
            AND "evidenceKind"=${missing.toUpperCase()}`;
      }
    });
    const original = await evidence(s.key);
    expect(original).toHaveLength(({ business: 1, security: 4, sourceKey: 4 } as Record<string, number>)[missing] ?? 5);
    const code = missing === "command" ? "P0002" : ["item", "replacement"].includes(missing) ? "P7044" : "P7041";
    await expect(result(s.key)).rejects.toMatchObject({ meta: { code } });
    await expect(purge(s.key)).rejects.toMatchObject({ meta: { code } });
    await expect(apply(s.key)).rejects.toMatchObject({ meta: { code: missing === "command" ? "P0002" : "P7046" } });
    expect(await evidence(s.key)).toEqual(original);
  },
);

it("실제 변경 없이 증거만 넣거나 증거 없이 원본만 바꾼 T를 양쪽 지연 검사에서 거절한다", async () => {
  const s = await seed();
  for (const evidenceOnly of [true, false]) {
    await expect(db.admin.$transaction(async tx => {
      if (evidenceOnly) {
        await tx.$executeRaw`INSERT INTO public."TransitionEvidence"
          SELECT e.* FROM protected_data.sample_command c,
            protected_internal.sample_expected(jsonb_populate_record(c,jsonb_build_object('applied_at',clock_timestamp()))) e
          WHERE c.id=${s.key}::uuid`;
      } else {
        await tx.$executeRaw`UPDATE protected_data.sample_item SET revision=revision+1,command_id=${s.key}::uuid,pos=1
          WHERE id=${s.ids[0]}::uuid`;
      }
      await tx.$executeRaw`SET CONSTRAINTS ALL IMMEDIATE`;
    })).rejects.toMatchObject({ meta: { code: "P7045" } });
    await expectUnchanged(s);
  }
});

it("중간 대상이 누락된 집합은 공통 지연 검사에서도 거절한다", async () => {
  const s = await seed();
  await expect(db.admin.$transaction(async tx => {
    await tx.$executeRaw`INSERT INTO public."TransitionEvidence"
      SELECT e.* FROM protected_data.sample_command c,
        protected_internal.sample_expected(jsonb_populate_record(c,jsonb_build_object('applied_at',clock_timestamp()))) e
      WHERE c.id=${s.key}::uuid AND e."position" <> 2`;
    await tx.$executeRaw`SET CONSTRAINTS public."TransitionEvidence_group" IMMEDIATE`;
  })).rejects.toMatchObject({ meta: { code: "P7043" } });
  await expectUnchanged(s);
});

it.each(["revoke", "deadline", "actor"])("지연 FK 대기 중 %s 경합에서 자격 변경과 확정을 직렬화한다", async fault => {
  const s = await seed();
  const candidate = fault === "actor" ? await db.admin.actor.create({
    data: { workspaceId: s.space, workspaceMemberId: s.member, type: "SYSTEM" },
  }) : null;
  if (fault === "deadline") {
    await db.admin.$executeRaw`UPDATE protected_data.sample_command SET expires_at=clock_timestamp()+interval '2 seconds'
      WHERE id=${s.key}::uuid`;
  }
  let pending: Promise<unknown> | undefined;
  try {
    await db.locker.$transaction(async tx => {
      const [parent] = await tx.$queryRaw<{ pid: number }[]>`
        SELECT pg_backend_pid() AS pid FROM protected_data.parent WHERE id=1 FOR UPDATE`;
      if (!parent) throw new Error("Missing parent");
      pending = apply(s.key).catch((error: unknown) => error);
      const until = performance.now() + 5000;
      for (;;) {
        const [wait] = await db.admin.$queryRaw<{ expired: boolean }[]>`
          SELECT c.expires_at<=clock_timestamp() AS expired FROM pg_stat_activity a,protected_data.sample_command c
          WHERE c.id=${s.key}::uuid AND a.usename='oh_writer' AND a.datname=current_database()
            AND a.xact_start<c.expires_at AND ${parent.pid}::int=ANY(pg_blocking_pids(a.pid))`;
        if (wait && (fault !== "deadline" || wait.expired)) break;
        if (performance.now() >= until) throw new Error("Missing deferred wait");
        await delay(15);
      }
      await expectUnchanged(s);
      if (candidate) {
        // 1. FK 열을 바꾸지 않는 종류 변경도 사람 후보의 유일성을 바꾼다.
        await expect(db.admin.$transaction(async other => {
          await other.$executeRaw`SET LOCAL lock_timeout='300ms'`;
          await other.$executeRaw`UPDATE public."Actor" SET type='WORKSPACE_MEMBER' WHERE id=${candidate.id}::uuid`;
        })).rejects.toMatchObject({ meta: { code: "55P03" } });
      }
      if (fault === "revoke") {
        await db.admin.$executeRaw`REVOKE EXECUTE ON FUNCTION protected_api.apply_sample(text) FROM oh_writer`;
      }
    }, { timeout: 12000 });
    if (candidate) {
      // 2. 적용 직후의 변경은 허용하되 이미 두 명이 된 소속의 결과 열람은 거절한다.
      expect(await pending).toBe(3n);
      await db.admin.actor.update({ where: { id: candidate.id }, data: { type: "WORKSPACE_MEMBER" } });
      await expect(result(s.key)).rejects.toThrow("Actor unavailable");
      expect(await evidence(s.key)).toHaveLength(5);
      return;
    }
    expect(await pending).toMatchObject({ meta: { code: "P7002" } });
  } finally {
    await pending;
    if (fault === "revoke") {
      await db.admin.$executeRaw`GRANT EXECUTE ON FUNCTION protected_api.apply_sample(text) TO oh_writer`;
    }
  }
  await expectUnchanged(s);
});

// 기능 : 시험용 허용 목록만 한 T에서 잠시 걷어 낸다. 유효한 행도 반드시 rollback하며 업무 등록은 하지 않는다.
async function checkShape(rows: readonly object[], failure?: string) {
  const stop = new Error("Shape checked");
  const attempt = db.admin.$transaction(async tx => {
    await tx.$executeRaw`ALTER TABLE public."TransitionEvidence" DROP CONSTRAINT sample_only`;
    for (const row of rows) {
      await tx.$executeRaw`INSERT INTO public."TransitionEvidence"
        SELECT (jsonb_populate_record(NULL::public."TransitionEvidence",${JSON.stringify(row)}::jsonb)).*`;
    }
    await tx.$executeRaw`SET CONSTRAINTS public."TransitionEvidence_group" IMMEDIATE`;
    throw stop;
  });
  if (failure) await expect(attempt).rejects.toMatchObject({ meta: { code: failure } });
  else await expect(attempt).rejects.toBe(stop);
}

// 기능 : 실제 DB의 UUID 바이트 순서와 같은 합성 비교 키를 만든다.
function commandSource(space: string, member: string) {
  return "\\x" + (space + member).replaceAll("-", "") + "ab".repeat(32);
}

it("요청 UUID는 지정된 네 동작의 최초 적용 보안 머리에만 두며 누락·부분 귀속과 잘못된 위임을 막는다", async () => {
  const s = await seed(0);
  const head = {
    domain: "INVOICE", sourceKey: commandSource(s.space, s.member), phase: "APPLIED", step: 0,
    evidenceKind: "SECURITY", position: 0, size: 0, operation: "EDIT", outcome: "DONE", occurredAt: new Date(),
    workspaceId: s.space, actorId: s.actor, membershipId: s.member, userId: s.account, roleAtEvent: "OWNER",
    subjectKind: "INVOICE", subjectId: s.key, requestId: randomUUID(),
  };
  for (const [domain, operation] of [["INVOICE", "CREATE"], ["INVOICE", "EDIT"],
    ["PROPOSAL", "SET_REMINDER"], ["PROPOSAL", "ADD_RULE"]]) {
    const row = { ...head, domain, operation, subjectKind: domain };
    await checkShape([row]);
    await checkShape([{ ...row, requestId: null }], "23514");
  }
  for (const patch of [
    { membershipId: null }, { actorId: null }, { userId: null }, { workspaceId: null }, { roleAtEvent: null },
    { evidenceKind: "BUSINESS" }, { step: 1 }, { phase: "BOUND" }, { position: 1, size: 1 }, { reason: "Bad" },
    { sourceKey: commandSource(s.space, randomUUID()) }, { operation: "NEW" }, { observationSource: "ORDER" },
    { verificationCount: 0 }, { cutoffOrder: 0, accessRevision: 0 },
    { cutoffOrder: 0, memberRevision: 0, accessRevision: 0 }, { beforeVersion: -1 }, { afterVersion: -1 },
  ]) await checkShape([{ ...head, ...patch }], "23514");
  const delegated = { ...head, domain: "SHAPE", operation: "DELEGATE", phase: "BOUND", requestId: null,
    cutoffOrder: 1, memberRevision: 0, accessRevision: 0 };
  await checkShape([delegated]);
  const group = { ...delegated, size: 1 };
  const item = { ...group, position: 1, cutoffOrder: null, memberRevision: null, accessRevision: null };
  await checkShape([group, { ...item, roleAtEvent: null }]);
  await checkShape([group, { ...item, size: 2 }], "P7043");
  await checkShape([item], "P7043");
  await checkShape([group, group], "23505");
  await checkShape([group, { ...item, roleAtEvent: "MEMBER" }], "P7043");
  for (const patch of [{ memberRevision: null }, { cutoffOrder: -1 }, { userId: null }, { position: 1, size: 1 }]) {
    await checkShape([{ ...delegated, ...patch }], "23514");
  }
  await checkShape([{ ...head, actorId: randomUUID() }], "23503");
  await checkShape([{ ...head, step: "9223372036854775808" }], "22003");
  await checkShape([{ ...head, size: "2147483648" }], "22003");
  await checkShape([{ ...head, size: 2147483647 }], "P7043");
});

it("구독 관찰은 같은 출처의 다른 순번 재삽입을 막고 상충과 일반 판정을 구분한다", async () => {
  const s = await seed(0);
  const row = {
    domain: "SUBSCRIPTION", sourceKey: "\\x" + s.key.replaceAll("-", ""), phase: "OBSERVED", step: 1,
    evidenceKind: "BUSINESS", position: 0, size: 0, operation: "BUY", outcome: "APPROVED", workspaceId: s.space,
    subjectKind: "PURCHASE", subjectId: s.key, observedAt: new Date(), occurredAt: new Date(),
    observationSource: "ORDER", observationKey: "\\x" + "cd".repeat(32), observationValueHash: "\\x" + "ef".repeat(32),
  };
  await checkShape([row, { ...row, evidenceKind: "SECURITY" }, { ...row, phase: "CONFLICT", outcome: "MISMATCH" }]);
  await checkShape([row, { ...row, step: 2 }], "23505");
  for (const patch of [
    { userId: s.account }, { step: 0 }, { outcome: "MISMATCH" }, { observedAt: null }, { observationKey: null },
    { observationSource: "OTHER" }, { observationValueHash: "\\xaa" }, { subjectId: randomUUID() }, { size: 1 },
  ]) await checkShape([{ ...row, ...patch }], "23514");
});

it("CSV 검산 전용 세 단계의 행 수·내용 길이·검산값과 NULL 조합을 강제한다", async () => {
  const s = await seed(0);
  const bound = {
    domain: "LEDGER", sourceKey: commandSource(s.space, s.member), phase: "BOUND", step: 0,
    evidenceKind: "VERIFICATION", position: 0, size: 0, operation: "CSV_EXPORT", outcome: "DONE",
    workspaceId: s.space, actorId: s.actor, membershipId: s.member, userId: s.account, roleAtEvent: "OWNER",
    subjectKind: "EXPORT", subjectId: s.key, occurredAt: new Date(), verificationCount: 0,
    verificationHash: "\\x" + "12".repeat(32),
  };
  await checkShape([bound, { ...bound, phase: "APPLIED", verificationBytes: 49 }]);
  const imported = { ...bound, phase: "APPLIED", operation: "CSV_IMPORT", subjectKind: "IMPORT", verificationCount: 1000 };
  await checkShape([imported]);
  for (const patch of [
    { phase: "APPLIED" }, { phase: "APPLIED", verificationBytes: 48 }, { verificationBytes: 49 },
    { verificationCount: null }, { verificationHash: null }, { subjectId: null }, { verificationCount: -1 },
    { verificationHash: "\\x12" }, { operation: "CSV_IMPORT" }, { operation: "CREATE" }, { size: 1 },
    { cutoffOrder: 0, memberRevision: 0, accessRevision: 0 },
    { step: 1 }, { sourceKey: commandSource(randomUUID(), s.member) }, { evidenceKind: "BUSINESS" },
  ]) await checkShape([{ ...bound, ...patch }], "23514");
  for (const n of [0, 1001]) await checkShape([{ ...imported, verificationCount: n }], "23514");
});

it("같은 소속의 사람 Actor가 복수이면 임의의 하나를 사건 주체로 선택하지 않는다", async () => {
  const s = await seed();
  await db.admin.actor.create({ data: { workspaceId: s.space, workspaceMemberId: s.member, type: "WORKSPACE_MEMBER" } });
  await expect(apply(s.key)).rejects.toThrow("Actor unavailable");
  await expectUnchanged(s);
});

it("같은 원본을 역순으로 요청한 두 명령 중 한 집합만 확정한다", async () => {
  const s = await seed();
  const other = randomUUID();
  await db.admin.$executeRaw`
    INSERT INTO protected_data.sample_command (id,space,member,actor,account,targets,versions,dedicated,expires_at)
    SELECT ${other}::uuid,space,member,actor,account,${[...s.ids].reverse()}::uuid[],versions,dedicated,expires_at
    FROM protected_data.sample_command WHERE id=${s.key}::uuid`;
  const results = await Promise.allSettled([apply(s.key), apply(other, db.secondWriter)]);
  expect(results.filter(r => r.status === "fulfilled")).toEqual([{ status: "fulfilled", value: 3n }]);
  expect(results.find(r => r.status === "rejected")).toMatchObject({ reason: { meta: { code: "P7044" } } });
  const [winner, loser] = results[0]?.status === "fulfilled" ? [s.key, other] : [other, s.key];
  expect(await evidence(loser)).toHaveLength(0);
  expect(await evidence(winner)).toHaveLength(5);
  await expect(result(winner)).resolves.toEqual([{ n: 3n }]);
});

it("대상 1천 건의 입력 순서와 머리 2건을 검산하고 원본에서 역조사한다", async () => {
  const s = await seed(1000);
  await expect(apply(s.key)).resolves.toBe(1000n);
  const rows = await evidence(s.key);
  expect(rows).toHaveLength(1002);
  expect(rows.slice(1, -1).map(r => r.subjectId)).toEqual(s.ids);
  const id = s.ids.at(-1);
  if (!id) throw new Error("Expected final target");
  const reverse = await db.admin.transitionEvidence.findMany({
    where: { workspaceId: s.space, subjectKind: "ITEM", subjectId: id, afterVersion: 8n },
    select: { position: true, size: true, phase: true },
  });
  expect(reverse).toEqual([{ position: 1000, size: 1000, phase: "APPLIED" }]);
});

it("명령 연결 없이 판만 변경할 수 없다", async () => {
  const s = await seed();
  await expect(db.admin.$transaction(async tx => {
    await tx.$executeRaw`UPDATE protected_data.sample_item SET revision=8 WHERE space=${s.space}::uuid`;
    await tx.$executeRaw`SET CONSTRAINTS protected_data.sample_item_pair IMMEDIATE`;
  })).rejects.toMatchObject({ meta: { code: "P7045" } });
  await expectUnchanged(s);
});

it.each(["before", "after"])("지연 검사 %s에 같은 T로 네 번째 원본 효과를 추가하면 전체 취소한다", async timing => {
  const s = await seed();
  await expect(db.admin.$transaction(async tx => {
    await tx.$executeRaw`UPDATE protected_data.sample_command
      SET applied_at=clock_timestamp(),applied_xid=pg_current_xact_id(),gate=1 WHERE id=${s.key}::uuid`;
    await tx.$executeRaw`UPDATE protected_data.sample_item i SET revision=8,command_id=c.id,pos=array_position(c.targets,i.id)
      FROM protected_data.sample_command c WHERE c.id=${s.key}::uuid AND i.space=c.space`;
    await tx.$executeRaw`INSERT INTO public."TransitionEvidence" SELECT e.*
      FROM protected_data.sample_command c, protected_internal.sample_expected(c) e WHERE c.id=${s.key}::uuid`;
    // 실제 3건과 증거 5행을 맞춘 뒤 명령 전체 검사의 양쪽에서 동일한 추가 효과를 시도한다.
    if (timing === "after") await tx.$executeRaw`SET CONSTRAINTS ALL IMMEDIATE`;
    await tx.$executeRaw`INSERT INTO protected_data.sample_item VALUES
      (gen_random_uuid(),${s.space}::uuid,8,${s.key}::uuid,4)`;
    if (timing === "before") await tx.$executeRaw`SET CONSTRAINTS protected_data.sample_command_pair IMMEDIATE`;
  })).rejects.toMatchObject({ meta: { code: "P7044" } });
  await expectUnchanged(s);
});

it.each(["missing_event", "wrong_event", "no_security"])("전용 사건과 보안 근거 중 %s 결함은 함께 취소된다", async fault => {
  const s = await seed(0, true);
  await db.admin.$executeRaw`INSERT INTO protected_data.sample_fault VALUES (${s.key}::uuid,${fault})`;
  const code = fault === "no_security" ? "P7041" : "P7048";
  await expect(apply(s.key)).rejects.toMatchObject({ meta: { code } });
  await expectUnchanged(s);
});

it("전용 사건의 유실은 원 결과·정리·재실행을 닫으며 정상 정리 때는 독립 사건을 보존한다", async () => {
  for (const lost of [true, false]) {
    const s = await seed(0, true);
    await expect(apply(s.key)).resolves.toBe(0n);
    await db.admin.$executeRaw`UPDATE protected_data.sample_command SET purge_after=clock_timestamp()
      WHERE id=${s.key}::uuid`;
    if (lost) {
      await db.admin.$transaction(async tx => {
        await tx.$executeRaw`SET LOCAL session_replication_role = replica`;
        expect(await tx.$executeRaw`DELETE FROM protected_data.sample_event WHERE command_id=${s.key}::uuid`).toBe(1);
      });
      await expect(result(s.key)).rejects.toMatchObject({ meta: { code: "P7048" } });
      await expect(purge(s.key)).rejects.toMatchObject({ meta: { code: "P7048" } });
      expect(await evidence(s.key)).toHaveLength(1);
    } else {
      await expect(purge(s.key)).resolves.toEqual([{ n: 1n }]);
      expect(await db.admin.$queryRaw`SELECT actor FROM protected_data.sample_event
        WHERE command_id=${s.key}::uuid`).toEqual([{ actor: s.actor }]);
      await expect(result(s.key)).rejects.toThrow("No retained result");
    }
    await expect(apply(s.key)).rejects.toMatchObject({ meta: { code: "P7046" } });
  }
});

it("전용 사건과 공통 업무 머리를 중복 저장할 수 없다", async () => {
  const s = await seed(0, true);
  await apply(s.key);
  await expect(db.admin.$transaction(async tx => {
    await tx.$executeRaw`INSERT INTO public."TransitionEvidence" SELECT e.*
      FROM protected_data.sample_command c,
        protected_internal.sample_expected(jsonb_populate_record(c,'{"dedicated":false}')) e
      WHERE c.id=${s.key}::uuid AND e."evidenceKind"='BUSINESS'`;
    await tx.$executeRaw`SET CONSTRAINTS public.sample_evidence_pair IMMEDIATE`;
  })).rejects.toMatchObject({ meta: { code: "P7048" } });
  await expect(result(s.key)).resolves.toEqual([{ n: 0n }]);
});

it("이전 RR 관찰로 현재 소속의 원 결과를 재인가할 수 없다", async () => {
  const s = await seed();
  await apply(s.key);
  await expect(db.writer.$transaction(async tx => {
    // 1. 초기 snapshot 이후 다른 연결이 사람 후보를 추가해도 기존 Actor의 FK는 그대로다.
    await tx.$queryRaw`SELECT pg_current_snapshot()::text`;
    await db.admin.actor.create({ data: { workspaceId: s.space, workspaceMemberId: s.member, type: "WORKSPACE_MEMBER" } });
    return tx.$queryRaw`SELECT protected_api.sample_result(${s.key})`;
  }, { isolationLevel: "RepeatableRead" })).rejects.toThrow("Expected RC");
  await expect(result(s.key)).rejects.toThrow("Actor unavailable");
});
