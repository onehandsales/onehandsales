import { setTimeout as delay } from "node:timers/promises";
import { id, rejects, run, type Fixture } from "./fixture";
import { reconcile } from "./integrity";

// 기능 : 별도 연결에서 대기 진입을 실제 확인하고 난 뒤에만 승인 조건을 변경한다.
export async function blocked(db: Fixture, reference: ReadonlyMap<string,string>, n: number, change: () => Promise<unknown>, state: string, blockedRecheck = false) {
  let outcome: Promise<string> | undefined;
  await db.locker.$transaction(async tx => {
    const [lock] = await tx.$queryRaw<{ pid: number }[]>`
      SELECT pg_backend_pid() AS pid FROM pg_advisory_xact_lock(705,-1)`;
    outcome = db.apply(n, {}, state === "timeout" ? 650 : 5000).then(() => "committed", error => {
      const code = error?.meta?.code ?? error?.code;
      if (state === "timeout" && (code === "57014" || code === "P2028" || error?.message === "Request time budget exhausted")) return state;
      if (state === "disconnect" && ["P1017","57P01","P2028"].includes(code)) return state;
      return String(code);
    });
    const limit = performance.now() + 3000;
    while (true) {
      const [seen] = await db.admin.$queryRaw<{ held: boolean }[]>`
        SELECT EXISTS(SELECT FROM pg_stat_activity WHERE usename='oh_migrator'
          AND ${lock!.pid}::int=ANY(pg_blocking_pids(pid)) AND wait_event='advisory') AS held`;
      if (seen?.held) break;
      if (performance.now() >= limit) throw Error("Deferred wait not observed");
      await delay(10);
    }
    await change();
  });
  expect(await outcome).toBe(state);
  expect(await reconcile(db.admin, run, id("U", n), null, reference)).toBe(!blockedRecheck);
}

// 기능 : 스키마 거절과 별도로 실제 객체 ACL·PUBLIC 경유·비로그인 소유자의 최소 권한을 검사한다.
export async function verifyPermissions(db: Fixture, reference: ReadonlyMap<string,string>) {
  const { admin, caller, denied, writer, cleaner } = db;
  for (const client of [caller, denied, writer, cleaner]) {
    for (const command of ['SELECT * FROM public."AuthSession"', 'INSERT INTO public."AuthSessionEvent" DEFAULT VALUES',
      'UPDATE public."User" SET "authCutoffOrder"=0', 'DELETE FROM public."AuthSessionEvent"',
      'TRUNCATE public."AuthSessionEvent"', 'SELECT protected_internal.b05_match(NULL,NULL)',
      "SET ROLE oh_baseline_owner", "SET ROLE oh_ddl", "CREATE TEMP TABLE b05_plan(k int)",
      'SELECT * FROM protected_data.b05_plan', 'SELECT * FROM public."AuthIssueOrderSeq"', "SELECT nextval('public.\"AuthIssueOrderSeq\"')", "SELECT setval('public.\"AuthIssueOrderSeq\"',1)"]) {
      await rejects(client.$executeRawUnsafe(command), "42501");
    }
    if (client !== caller) await rejects(client.$executeRaw`SELECT protected_api.baseline(NULL,NULL)`, "42501");
  }
  const acl = await admin.$queryRaw`
    SELECT r.rolname FROM pg_roles r WHERE r.rolname IN ('oh_migrator','oh_denied','oh_writer','oh_cleaner')
      AND (EXISTS (SELECT FROM pg_class c WHERE c.relname IN
        ('User','UserOAuthAccount','AuthDevice','AuthSession','AuthSessionEvent','b05_plan','b05_gate')
        AND (has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
          OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE')))
        OR has_sequence_privilege(r.oid,'public."AuthIssueOrderSeq"','USAGE,SELECT,UPDATE')
        OR EXISTS (SELECT FROM pg_proc p WHERE p.proname LIKE 'b05_%' AND has_function_privilege(r.oid,p.oid,'EXECUTE')))`;
  expect(acl).toEqual([]);
  await rejects(caller.$transaction(tx => tx.$queryRaw`SELECT protected_api.baseline(NULL,NULL)`,
    { isolationLevel: "RepeatableRead" }), "P7511");
  await rejects(caller.$queryRaw`SELECT protected_api.baseline(NULL,NULL)`, "P7512");
  const [target] = await admin.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
  if (!target || !/^oh_b02_[a-f0-9]{16}$/.test(target.db)) throw Error("Invalid fixture");
  // 1. 마지막 대기 중 시간 제한·연결 종료를 재현하고 새 연결에서 rollback을 확인한다.
  await blocked(db, reference, 2, () => delay(800), "timeout");
  await blocked(db, reference, 2, async () => {
    const killed = await admin.$queryRaw`SELECT pg_terminate_backend(pid) AS closed FROM pg_stat_activity
      WHERE datname=current_database() AND usename='oh_migrator' AND wait_event='advisory'
        AND cardinality(pg_blocking_pids(pid))=1`;
    expect(killed).toEqual([{ closed: true }]);
  }, "disconnect");
  await caller.$disconnect();
  // 2. 기존 접속에 남은 권한만 신뢰하는 경우를 배제한다.
  const rights = [
    ['GRANT REFERENCES ("id") ON public."AuthSession" TO oh_denied',
      'REVOKE REFERENCES ("id") ON public."AuthSession" FROM oh_denied'],
    ["GRANT SELECT ON protected_data.b05_install TO oh_writer",
      "REVOKE SELECT ON protected_data.b05_install FROM oh_writer"],
    ["GRANT SELECT ON protected_data.b05_plan TO oh_migrator",
      "REVOKE SELECT ON protected_data.b05_plan FROM oh_migrator"],
    ["GRANT USAGE ON SCHEMA protected_internal TO oh_migrator",
      "REVOKE USAGE ON SCHEMA protected_internal FROM oh_migrator"],
    ["GRANT EXECUTE ON FUNCTION protected_internal.b05_match(uuid,timestamptz) TO oh_denied",
      "REVOKE EXECUTE ON FUNCTION protected_internal.b05_match(uuid,timestamptz) FROM oh_denied"],
    ["ALTER ROLE oh_baseline_owner CREATEDB", "ALTER ROLE oh_baseline_owner NOCREATEDB"],
    ["ALTER ROLE oh_migrator NOLOGIN", "ALTER ROLE oh_migrator LOGIN"],
    ["GRANT oh_denied TO oh_migrator", "REVOKE oh_denied FROM oh_migrator"],
    ['GRANT UPDATE ("loginVersion") ON public."AuthSession" TO oh_writer',
      'REVOKE UPDATE ("loginVersion") ON public."AuthSession" FROM oh_writer'],
    ["GRANT EXECUTE ON FUNCTION protected_api.baseline(uuid,uuid) TO PUBLIC",
      "REVOKE EXECUTE ON FUNCTION protected_api.baseline(uuid,uuid) FROM PUBLIC"],
    ["UPDATE protected_data.b05_gate SET frozen=false", "UPDATE protected_data.b05_gate SET frozen=true"],
    ...["EXECUTE ON FUNCTION protected_api.baseline(uuid,uuid)", "USAGE ON SCHEMA protected_api",
      "CONNECT ON DATABASE " + target.db].map(right => [`REVOKE ${right} FROM oh_migrator`, `GRANT ${right} TO oh_migrator`]),
  ];
  for (const [remove, restore] of rights) {
    try {
      await blocked(db, reference, 2, () => admin.$executeRawUnsafe(remove!), "P7516", remove!.includes("frozen=false"));
    } finally { await admin.$executeRawUnsafe(restore!); }
    expect(await reconcile(admin, run, id("U", 2), null, reference)).toBe(true);
  }
}
